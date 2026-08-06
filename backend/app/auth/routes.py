import json
import logging
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from jose import JWTError
from pydantic import BaseModel
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.mail import (
    send_reset_password_email,
    send_set_password_email,
)
from app.auth.utils import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_secure_token,
    hash_password,
    is_valid_email,
    is_valid_password,
    verify_password,
)
from app.config import config
from app.db import get_db
from app.models import AuthProviderEnum, User

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])

limiter = Limiter(key_func=get_remote_address)

TOKEN_TTL = timedelta(hours=24)
RESET_TOKEN_TTL = timedelta(hours=1)

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


# ---------------------------------------------------------------------------
# Request/Response schemas
# ---------------------------------------------------------------------------


class SignupRequest(BaseModel):
    email: str
    name: str = ""


class SetPasswordRequest(BaseModel):
    token: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class MessageResponse(BaseModel):
    message: str


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


async def _issue_tokens(db: AsyncSession, user: User) -> TokenResponse:
    access_token = create_access_token(str(user.id))
    refresh_token = create_refresh_token(str(user.id))
    user.refresh_token = refresh_token
    await db.commit()
    return TokenResponse(
        access_token=access_token, refresh_token=refresh_token, token_type="bearer"
    )


def _email_key_func(request: Request) -> str:
    """Extract email from request body for per-email rate limiting."""
    try:
        raw = getattr(request, "_body", None)
        if raw:
            email = json.loads(raw).get("email", "")
            if email:
                return email
    except Exception:
        pass
    return get_remote_address(request)


# ---------------------------------------------------------------------------
# Signup / set password / login
# ---------------------------------------------------------------------------


@router.post(
    "/signup", response_model=MessageResponse, status_code=status.HTTP_201_CREATED
)
@limiter.limit("10/hour")
async def signup(
    request: Request,
    payload: SignupRequest,
    db: AsyncSession = Depends(get_db),
):
    if not is_valid_email(payload.email):
        raise HTTPException(status_code=400, detail="Invalid email format")

    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if user is not None:
        if user.auth_provider == AuthProviderEnum.google:
            raise HTTPException(
                status_code=409,
                detail="Account exists via Google, use Google login",
            )
        raise HTTPException(
            status_code=409, detail="Account already exists, please login"
        )

    name = payload.name.strip() or payload.email.split("@")[0]
    user = User(
        name=name,
        email=payload.email,
        hashed_password=None,
        auth_provider=AuthProviderEnum.email,
        is_verified=False,
        is_active=True,
    )
    token = generate_secure_token()
    user.verification_token = token
    user.verification_token_expiry = datetime.now(timezone.utc) + TOKEN_TTL
    db.add(user)
    await db.commit()
    await db.refresh(user)

    try:
        await send_set_password_email(user.email, token)
    except Exception as e:
        logger.warning("Failed to send set-password email to %s: %s", user.email, e)

    return MessageResponse(
        message="Account created. Check your email to set your password."
    )


@router.post("/set-password", response_model=TokenResponse)
@limiter.limit("10/hour")
async def set_password(
    request: Request,
    payload: SetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.verification_token == payload.token)
    )
    user = result.scalar_one_or_none()

    if user is None or user.verification_token_expiry is None:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if user.verification_token_expiry < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if not is_valid_password(payload.password):
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must be at least 8 characters and include uppercase, "
                "lowercase, digit and special characters"
            ),
        )

    user.hashed_password = hash_password(payload.password)
    user.is_verified = True
    user.verification_token = None
    user.verification_token_expiry = None
    await db.commit()

    return await _issue_tokens(db, user)


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/15minutes")
async def login(
    request: Request,
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    if not is_valid_email(payload.email):
        raise HTTPException(status_code=400, detail="Invalid email format")

    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=404, detail="Email does not exist"
        )
    if user.auth_provider != AuthProviderEnum.email:
        raise HTTPException(
            status_code=401, detail="Invalid credentials"
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")
    if not user.is_verified:
        raise HTTPException(
            status_code=403, detail="Email not verified. Please verify your email first."
        )
    if not verify_password(payload.password, user.hashed_password or ""):
        raise HTTPException(status_code=401, detail="Invalid password")

    return await _issue_tokens(db, user)


# ---------------------------------------------------------------------------
# Password reset
# ---------------------------------------------------------------------------


@router.post("/forgot-password", response_model=MessageResponse)
@limiter.limit("3/hour", key_func=_email_key_func)
async def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    if not is_valid_email(payload.email):
        raise HTTPException(status_code=400, detail="Invalid email format")

    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(status_code=404, detail="Account does not exist")

    if user.auth_provider == AuthProviderEnum.google:
        raise HTTPException(
            status_code=400, detail="You signed up with Google, use Google login"
        )

    # 2-minute cooldown check (RESET_TOKEN_TTL is 1 hour)
    if user.reset_token_expiry:
        cooldown_threshold = user.reset_token_expiry - timedelta(minutes=58)
        if datetime.now(timezone.utc) < cooldown_threshold:
            raise HTTPException(
                status_code=429, detail="Please wait 2 minutes before requesting another reset link"
            )

    token = generate_secure_token()
    user.reset_token = token
    user.reset_token_expiry = datetime.now(timezone.utc) + RESET_TOKEN_TTL
    await db.commit()

    try:
        await send_reset_password_email(user.email, token)
    except Exception as e:
        logger.warning("Failed to send reset-password email to %s: %s", user.email, e)

    return MessageResponse(
        message="A reset email has been sent."
    )


@router.post("/reset-password", response_model=MessageResponse)
@limiter.limit("5/hour")
async def reset_password(
    request: Request,
    payload: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.reset_token == payload.token)
    )
    user = result.scalar_one_or_none()

    if user is None or user.reset_token_expiry is None:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if user.reset_token_expiry < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if not is_valid_password(payload.password):
        raise HTTPException(
            status_code=400,
            detail=(
                "Password must be at least 8 characters and include uppercase, "
                "lowercase, digit and special characters"
            ),
        )

    if verify_password(payload.password, user.hashed_password or ""):
        raise HTTPException(
            status_code=400, detail="New password cannot be the same as the old password"
        )

    user.hashed_password = hash_password(payload.password)
    user.reset_token = None
    user.reset_token_expiry = None
    await db.commit()

    return MessageResponse(message="Password reset successful. You can now login.")


# ---------------------------------------------------------------------------
# Refresh / logout
# ---------------------------------------------------------------------------


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("10/hour")
async def refresh(
    request: Request,
    payload: RefreshRequest,
    db: AsyncSession = Depends(get_db),
):
    try:
        decoded = decode_token(payload.refresh_token)
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    sub = decoded.get("sub")
    try:
        user_uuid = uuid.UUID(str(sub))
    except (ValueError, TypeError):
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()

    if user is None or user.refresh_token != payload.refresh_token:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")

    return await _issue_tokens(db, user)


@router.post("/logout", response_model=MessageResponse)
@limiter.limit("10/hour")
async def logout(
    request: Request,
    payload: LogoutRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.refresh_token == payload.refresh_token)
    )
    user = result.scalar_one_or_none()
    if user is not None:
        user.refresh_token = None
        await db.commit()
    return MessageResponse(message="Logged out successfully.")


# ---------------------------------------------------------------------------
# Google OAuth
# ---------------------------------------------------------------------------


@router.get("/google", include_in_schema=True)
async def google_login():
    params = {
        "client_id": config.GOOGLE_CLIENT_ID,
        "redirect_uri": config.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "online",
        "prompt": "select_account",
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return RedirectResponse(f"{GOOGLE_AUTH_URL}?{query}")


@router.get("/google/callback")
async def google_callback(
    request: Request,
    code: str | None = None,
    error: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    if error:
        return RedirectResponse(
            f"{config.FRONTEND_URL}/login?error=google_auth_cancelled"
        )
    if not code:
        return RedirectResponse(
            f"{config.FRONTEND_URL}/login?error=missing_code"
        )

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            token_resp = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": config.GOOGLE_CLIENT_ID,
                    "client_secret": config.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": config.GOOGLE_REDIRECT_URI,
                    "grant_type": "authorization_code",
                },
            )
            if token_resp.status_code != 200:
                logger.error("Google token exchange failed: %s %s", token_resp.status_code, token_resp.text)
                return RedirectResponse(
                    f"{config.FRONTEND_URL}/login?error=google_auth_failed"
                )

            token_data = token_resp.json()
            access_token = token_data.get("access_token")
            if not access_token:
                logger.error("Missing access_token in Google token response: %s", token_data)
                return RedirectResponse(
                    f"{config.FRONTEND_URL}/login?error=google_auth_failed"
                )

            userinfo_resp = await client.get(
                GOOGLE_USERINFO_URL,
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if userinfo_resp.status_code != 200:
                logger.error("Google userinfo request failed: %s %s", userinfo_resp.status_code, userinfo_resp.text)
                return RedirectResponse(
                    f"{config.FRONTEND_URL}/login?error=google_auth_failed"
                )
            info = userinfo_resp.json()
    except Exception as e:
        logger.exception("Error during Google OAuth HTTP exchange: %s", e)
        return RedirectResponse(
            f"{config.FRONTEND_URL}/login?error=google_auth_failed"
        )

    email = info.get("email")
    google_id = str(info.get("sub", ""))

    if not email:
        logger.error("Google userinfo response missing email: %s", info)
        return RedirectResponse(
            f"{config.FRONTEND_URL}/login?error=google_auth_failed"
        )

    name = info.get("name") or email.split("@")[0]

    try:
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if user is not None:
            if user.auth_provider == AuthProviderEnum.email:
                return RedirectResponse(
                    f"{config.FRONTEND_URL}/login?error=email_exists"
                )
            if not user.google_id:
                user.google_id = google_id
                await db.commit()
        else:
            result = await db.execute(select(User).where(User.google_id == google_id))
            user = result.scalar_one_or_none()
            if user is None:
                user = User(
                    name=name,
                    email=email,
                    hashed_password=None,
                    auth_provider=AuthProviderEnum.google,
                    is_verified=True,
                    is_active=True,
                    google_id=google_id,
                )
                db.add(user)
                await db.commit()
                await db.refresh(user)

        tokens = await _issue_tokens(db, user)
        return RedirectResponse(
            f"{config.FRONTEND_URL}/auth/callback?access_token={tokens.access_token}"
            f"&refresh_token={tokens.refresh_token}"
        )
    except Exception as e:
        logger.exception("Error creating or authenticating Google user: %s", e)
        return RedirectResponse(
            f"{config.FRONTEND_URL}/login?error=google_auth_failed"
        )
