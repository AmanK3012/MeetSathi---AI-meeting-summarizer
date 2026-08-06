"""initial

Revision ID: 043c5d088c83
Revises:
Create Date: 2026-08-01 21:15:56.832845

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "043c5d088c83"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


platform_enum = postgresql.ENUM(
    "google_meet", "zoom", name="platform_enum", create_type=True
)
meeting_status_enum = postgresql.ENUM(
    "recording", "completed", name="meeting_status_enum", create_type=True
)
summary_type_enum = postgresql.ENUM(
    "rolling", "final", name="summary_type_enum", create_type=True
)


def upgrade() -> None:
    """Upgrade schema."""
    platform_enum.create(op.get_bind(), checkfirst=True)
    meeting_status_enum.create(op.get_bind(), checkfirst=True)
    summary_type_enum.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False, unique=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    op.create_table(
        "meetings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("title", sa.String(length=500), nullable=False),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "platform",
            postgresql.ENUM(
                "google_meet",
                "zoom",
                name="platform_enum",
                create_type=False,
            ),
            nullable=False,
            server_default="google_meet",
        ),
        sa.Column(
            "status",
            postgresql.ENUM(
                "recording",
                "completed",
                name="meeting_status_enum",
                create_type=False,
            ),
            nullable=False,
            server_default="recording",
        ),
    )
    op.create_index("ix_meetings_user_id", "meetings", ["user_id"])

    op.create_table(
        "participants",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("speaker_label", sa.String(length=50), nullable=False),
        sa.Column("resolved_name", sa.String(length=255), nullable=True),
    )
    op.create_index("ix_participants_meeting_id", "participants", ["meeting_id"])

    op.create_table(
        "transcript_chunks",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "participant_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("participants.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("text", sa.Text, nullable=False),
        sa.Column("start_time", sa.Float, nullable=False),
        sa.Column("end_time", sa.Float, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index(
        "ix_transcript_chunks_meeting_id", "transcript_chunks", ["meeting_id"]
    )
    op.create_index(
        "ix_transcript_chunks_participant_id",
        "transcript_chunks",
        ["participant_id"],
    )

    op.create_table(
        "summaries",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("content", sa.Text, nullable=False),
        sa.Column(
            "summary_type",
            postgresql.ENUM(
                "rolling", "final", name="summary_type_enum", create_type=False
            ),
            nullable=False,
            server_default="rolling",
        ),
        sa.Column(
            "generated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_summaries_meeting_id", "summaries", ["meeting_id"])

    op.create_table(
        "action_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("assignee", sa.String(length=255), nullable=True),
        sa.Column("task", sa.Text, nullable=False),
        sa.Column("timestamp", sa.Float, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_action_items_meeting_id", "action_items", ["meeting_id"])

    op.create_table(
        "decisions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("content", sa.Text, nullable=False),
        sa.Column("participants", postgresql.ARRAY(sa.String), nullable=False),
        sa.Column("timestamp", sa.Float, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_decisions_meeting_id", "decisions", ["meeting_id"])

    op.create_table(
        "topics",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("title", sa.String(length=500), nullable=False),
        sa.Column("summary", sa.Text, nullable=False),
        sa.Column("start_time", sa.Float, nullable=False),
        sa.Column("end_time", sa.Float, nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index("ix_topics_meeting_id", "topics", ["meeting_id"])

    op.create_table(
        "meeting_analytics",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "meeting_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("meetings.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column("total_duration", sa.Float, nullable=False, server_default="0.0"),
        sa.Column("speaker_talk_time", sa.JSON, nullable=False),
        sa.Column("word_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column("topic_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column("decision_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column(
            "action_item_count", sa.Integer, nullable=False, server_default="0"
        ),
        sa.Column(
            "generated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )
    op.create_index(
        "ix_meeting_analytics_meeting_id", "meeting_analytics", ["meeting_id"]
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index("ix_meeting_analytics_meeting_id", table_name="meeting_analytics")
    op.drop_table("meeting_analytics")

    op.drop_index("ix_topics_meeting_id", table_name="topics")
    op.drop_table("topics")

    op.drop_index("ix_decisions_meeting_id", table_name="decisions")
    op.drop_table("decisions")

    op.drop_index("ix_action_items_meeting_id", table_name="action_items")
    op.drop_table("action_items")

    op.drop_index("ix_summaries_meeting_id", table_name="summaries")
    op.drop_table("summaries")

    op.drop_index(
        "ix_transcript_chunks_participant_id", table_name="transcript_chunks"
    )
    op.drop_index("ix_transcript_chunks_meeting_id", table_name="transcript_chunks")
    op.drop_table("transcript_chunks")

    op.drop_index("ix_participants_meeting_id", table_name="participants")
    op.drop_table("participants")

    op.drop_index("ix_meetings_user_id", table_name="meetings")
    op.drop_table("meetings")

    op.drop_table("users")

    op.execute("DROP TYPE IF EXISTS summary_type_enum")
    op.execute("DROP TYPE IF EXISTS meeting_status_enum")
    op.execute("DROP TYPE IF EXISTS platform_enum")
