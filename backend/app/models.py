import enum
import uuid
from datetime import datetime
from typing import Any, List, Optional

from sqlalchemy import (
    ARRAY,
    JSON,
    Boolean,
    DateTime,
    Enum as SAEnum,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    Uuid as UUID,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship


from app.db import Base


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class PlatformEnum(str, enum.Enum):
    google_meet = "google_meet"
    zoom = "zoom"


class MeetingStatusEnum(str, enum.Enum):
    recording = "recording"
    completed = "completed"


class SummaryTypeEnum(str, enum.Enum):
    rolling = "rolling"
    final = "final"


class AuthProviderEnum(str, enum.Enum):
    email = "email"
    google = "google"


# ---------------------------------------------------------------------------
# Common UUID helper
# ---------------------------------------------------------------------------

def _uuid() -> uuid.UUID:
    return uuid.uuid4()


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    hashed_password: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True
    )
    auth_provider: Mapped[AuthProviderEnum] = mapped_column(
        SAEnum(AuthProviderEnum, name="auth_provider_enum"),
        nullable=False,
        default=AuthProviderEnum.email,
    )
    is_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    google_id: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, unique=True
    )
    reset_token: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    reset_token_expiry: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    verification_token: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True
    )
    verification_token_expiry: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    refresh_token: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meetings: Mapped[List["Meeting"]] = relationship(
        "Meeting", back_populates="user", cascade="all, delete-orphan"
    )


# ---------------------------------------------------------------------------
# Meetings
# ---------------------------------------------------------------------------

class Meeting(Base):
    __tablename__ = "meetings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )
    ended_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    platform: Mapped[PlatformEnum] = mapped_column(
        SAEnum(PlatformEnum, name="platform_enum"),
        nullable=False,
        default=PlatformEnum.google_meet,
    )
    status: Mapped[MeetingStatusEnum] = mapped_column(
        SAEnum(MeetingStatusEnum, name="meeting_status_enum"),
        nullable=False,
        default=MeetingStatusEnum.recording,
    )

    user: Mapped["User"] = relationship("User", back_populates="meetings")
    participants: Mapped[List["Participant"]] = relationship(
        "Participant", back_populates="meeting", cascade="all, delete-orphan"
    )
    transcript_chunks: Mapped[List["TranscriptChunk"]] = relationship(
        "TranscriptChunk", back_populates="meeting", cascade="all, delete-orphan"
    )
    summaries: Mapped[List["Summary"]] = relationship(
        "Summary", back_populates="meeting", cascade="all, delete-orphan"
    )
    action_items: Mapped[List["ActionItem"]] = relationship(
        "ActionItem", back_populates="meeting", cascade="all, delete-orphan"
    )
    decisions: Mapped[List["Decision"]] = relationship(
        "Decision", back_populates="meeting", cascade="all, delete-orphan"
    )
    topics: Mapped[List["Topic"]] = relationship(
        "Topic", back_populates="meeting", cascade="all, delete-orphan"
    )
    analytics: Mapped[Optional["MeetingAnalytics"]] = relationship(
        "MeetingAnalytics",
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan",
    )
    transcript: Mapped[Optional["Transcript"]] = relationship(
        "Transcript",
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan",
    )


# ---------------------------------------------------------------------------
# Participants
# ---------------------------------------------------------------------------

class Participant(Base):
    __tablename__ = "participants"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    speaker_label: Mapped[str] = mapped_column(String(50), nullable=False)
    resolved_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="participants")
    transcript_chunks: Mapped[List["TranscriptChunk"]] = relationship(
        "TranscriptChunk", back_populates="participant"
    )


# ---------------------------------------------------------------------------
# Transcript Chunks
# ---------------------------------------------------------------------------

class TranscriptChunk(Base):
    __tablename__ = "transcript_chunks"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    participant_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("participants.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    text: Mapped[str] = mapped_column(Text, nullable=False)
    start_time: Mapped[float] = mapped_column(Float, nullable=False)
    end_time: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="transcript_chunks")
    participant: Mapped[Optional["Participant"]] = relationship(
        "Participant", back_populates="transcript_chunks"
    )


# ---------------------------------------------------------------------------
# Transcript (Full)
# ---------------------------------------------------------------------------

class Transcript(Base):
    __tablename__ = "transcripts"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="transcript")


# ---------------------------------------------------------------------------
# Summaries
# ---------------------------------------------------------------------------

class Summary(Base):
    __tablename__ = "summaries"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    summary_type: Mapped[SummaryTypeEnum] = mapped_column(
        SAEnum(SummaryTypeEnum, name="summary_type_enum"),
        nullable=False,
        default=SummaryTypeEnum.rolling,
    )
    generated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="summaries")


# ---------------------------------------------------------------------------
# Action Items
# ---------------------------------------------------------------------------

class ActionItem(Base):
    __tablename__ = "action_items"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    assignee: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    task: Mapped[str] = mapped_column(Text, nullable=False)
    timestamp: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="action_items")


# ---------------------------------------------------------------------------
# Decisions
# ---------------------------------------------------------------------------

class Decision(Base):
    __tablename__ = "decisions"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    participants: Mapped[List[str]] = mapped_column(
        ARRAY(String).with_variant(JSON, "sqlite"), nullable=False, default=list
    )
    timestamp: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="decisions")


# ---------------------------------------------------------------------------
# Topics
# ---------------------------------------------------------------------------

class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    start_time: Mapped[float] = mapped_column(Float, nullable=False)
    end_time: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="topics")


# ---------------------------------------------------------------------------
# Meeting Analytics
# ---------------------------------------------------------------------------

class MeetingAnalytics(Base):
    __tablename__ = "meeting_analytics"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=_uuid
    )
    meeting_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    total_duration: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    speaker_talk_time: Mapped[Any] = mapped_column(JSON, nullable=False, default=dict)
    word_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    topic_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    decision_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    action_item_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    generated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow, nullable=False
    )

    meeting: Mapped["Meeting"] = relationship("Meeting", back_populates="analytics")
