from fastapi_mail import ConnectionConfig, FastMail, MessageSchema

from app.config import config

fm = FastMail(
    ConnectionConfig(
        MAIL_USERNAME=config.MAIL_USERNAME,
        MAIL_PASSWORD=config.MAIL_PASSWORD,
        MAIL_FROM=config.MAIL_FROM,
        MAIL_FROM_NAME="MeetSaathi",
        MAIL_PORT=config.MAIL_PORT,
        MAIL_SERVER=config.MAIL_SERVER,
        MAIL_STARTTLS=True,
        MAIL_SSL_TLS=False,
        USE_CREDENTIALS=True,
        VALIDATE_CERTS=True,
        TEMPLATE_FOLDER=None,
    )
)

FRONTEND_URL = config.FRONTEND_URL.rstrip("/")

def _base_html(title: str, body: str) -> str:
    return f"""
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
</head>
<body style="margin:0;padding:0;background:#0f0f0f;color:#ffffff;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f0f;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#1a1a1a;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.5);overflow:hidden;">
                    <tr>
                        <td style="padding:32px 32px 8px 32px;text-align:center;">
                            <span style="font-size:24px;font-weight:bold;color:#7c3aed;">MeetSaathi</span>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:8px 32px 24px 32px;">
                            {body}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 32px;text-align:center;background:#111111;border-top:1px solid #333333;">
                            <span style="font-size:12px;color:#888888;">This is an automated message, please do not reply.</span>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""

def _button(link: str, label: str) -> str:
    return f"""
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
            <td align="center" style="padding:16px 0;">
                <a href="{link}" target="_blank"
                   style="background:#7c3aed;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:8px;font-size:14px;font-weight:bold;display:inline-block;">
                    {label}
                </a>
            </td>
        </tr>
    </table>
    """

async def send_set_password_email(email: str, token: str) -> None:
    link = f"{FRONTEND_URL}/set-password?token={token}"
    html_body = f"""
    <p style="color:#e5e7eb;font-size:15px;line-height:1.6;">Hi there,</p>
    <p style="color:#e5e7eb;font-size:15px;line-height:1.6;">Thanks for signing up with <strong>MeetSaathi</strong>. To complete your registration, please set a password for your account.</p>
    {_button(link, "Set Your Password")}
    <p style="color:#a1a1aa;font-size:13px;line-height:1.5;">This link expires in 24 hours.</p>
    """
    plain_body = f"Thanks for signing up with MeetSaathi. To complete your registration, please set a password for your account using this link: {link}\n\nThis link expires in 24 hours.\n\nThis is an automated message, please do not reply."
    
    await fm.send_message(
        MessageSchema(
            subject="MeetSaathi — Set Your Password",
            recipients=[email],
            body=plain_body,
            html=_base_html("Set Your Password", html_body),
            subtype="html",
            reply_to=["no-reply@meetsaathi.com"]
        )
    )

async def send_reset_password_email(email: str, token: str) -> None:
    link = f"{FRONTEND_URL}/reset-password?token={token}"
    html_body = f"""
    <p style="color:#e5e7eb;font-size:15px;line-height:1.6;">Hi there,</p>
    <p style="color:#e5e7eb;font-size:15px;line-height:1.6;">We received a request to reset your <strong>MeetSaathi</strong> password. Click the button below to choose a new one.</p>
    {_button(link, "Reset Your Password")}
    <p style="color:#a1a1aa;font-size:13px;line-height:1.5;">This link expires in 1 hour. If you did not request this, ignore this email.</p>
    """
    plain_body = f"We received a request to reset your MeetSaathi password. Reset it using this link: {link}\n\nThis link expires in 1 hour. If you did not request this, ignore this email.\n\nThis is an automated message, please do not reply."
    
    await fm.send_message(
        MessageSchema(
            subject="MeetSaathi — Reset Your Password",
            recipients=[email],
            body=plain_body,
            html=_base_html("Reset Your Password", html_body),
            subtype="html",
            reply_to=["no-reply@meetsaathi.com"]
        )
    )

async def send_verification_email(email: str, token: str) -> None:
    link = f"{FRONTEND_URL}/verify-email?token={token}"
    html_body = f"""
    <p style="color:#e5e7eb;font-size:15px;line-height:1.6;">Hi there,</p>
    <p style="color:#e5e7eb;font-size:15px;line-height:1.6;">Please confirm your email address to activate your <strong>MeetSaathi</strong> account.</p>
    {_button(link, "Verify Email")}
    <p style="color:#a1a1aa;font-size:13px;line-height:1.5;">This link expires in 24 hours.</p>
    """
    plain_body = f"Please confirm your email address to activate your MeetSaathi account using this link: {link}\n\nThis link expires in 24 hours.\n\nThis is an automated message, please do not reply."
    
    await fm.send_message(
        MessageSchema(
            subject="MeetSaathi — Verify Your Email",
            recipients=[email],
            body=plain_body,
            html=_base_html("Verify Your Email", html_body),
            subtype="html",
            reply_to=["no-reply@meetsaathi.com"]
        )
    )
