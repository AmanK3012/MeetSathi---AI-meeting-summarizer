import logging
import time
from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import config
from app.db import get_db
from app.models import (
    ActionItem,
    Decision,
    Meeting,
    MeetingAnalytics,
    MeetingStatusEnum,
    Participant,
    PlatformEnum,
    Summary,
    SummaryTypeEnum,
    Topic,
    TranscriptChunk,
    User,
)
from app.repositories.action_items import ActionItemRepository
from app.repositories.analytics import AnalyticsRepository
from app.repositories.decisions import DecisionRepository
from app.repositories.meetings import MeetingRepository
from app.repositories.participants import ParticipantRepository
from app.repositories.summaries import SummaryRepository
from app.repositories.topics import TopicRepository
from app.repositories.transcript_chunks import TranscriptChunkRepository

logger = logging.getLogger(__name__)

DEFAULT_USER_EMAIL = "local@meetsaathi.local"
DEFAULT_USER_NAME = "Local User"


async def get_or_create_default_user(session: AsyncSession) -> User:
    """Single-user local setup: ensure a default user row exists."""
    result = await session.execute(
        select(User).where(User.email == DEFAULT_USER_EMAIL)
    )
    user = result.scalar_one_or_none()
    if user is not None:
        return user

    from app.models import AuthProviderEnum
    user = User(
        name=DEFAULT_USER_NAME,
        email=DEFAULT_USER_EMAIL,
        auth_provider=AuthProviderEnum.email,
    )
    session.add(user)
    await session.commit()
    await session.refresh(user)
    logger.info("Created default local user %s", user.id)
    return user


async def get_or_create_participant(
    session: AsyncSession,
    meeting_id,
    speaker_label: str,
    resolved_name: Optional[str] = None,
) -> Participant:
    """Upsert a participant row by (meeting_id, speaker_label)."""
    repo = ParticipantRepository(session)
    existing = await repo.get_by_speaker_label(meeting_id, speaker_label)
    if existing is not None:
        if resolved_name and existing.resolved_name != resolved_name:
            existing.resolved_name = resolved_name
            await session.commit()
            await session.refresh(existing)
        return existing

    participant = await repo.create(
        {
            "meeting_id": meeting_id,
            "speaker_label": speaker_label,
            "resolved_name": resolved_name,
        }
    )
    return participant
