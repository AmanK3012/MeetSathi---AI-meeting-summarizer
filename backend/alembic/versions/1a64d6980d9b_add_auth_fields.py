"""add auth fields to users

Revision ID: 1a64d6980d9b
Revises: 043c5d088c83
Create Date: 2026-08-02 00:00:00.000000

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "1a64d6980d9b"
down_revision: Union[str, Sequence[str], None] = "043c5d088c83"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


auth_provider_enum = postgresql.ENUM(
    "email", "google", name="auth_provider_enum", create_type=True
)


def upgrade() -> None:
    auth_provider_enum.create(op.get_bind(), checkfirst=True)

    op.add_column(
        "users",
        sa.Column("hashed_password", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column(
            "auth_provider",
            postgresql.ENUM(
                "email",
                "google",
                name="auth_provider_enum",
                create_type=False,
            ),
            nullable=False,
            server_default="email",
        ),
    )
    op.add_column(
        "users",
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default="false"),
    )
    op.add_column(
        "users",
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
    )
    op.add_column(
        "users",
        sa.Column("google_id", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("reset_token", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("reset_token_expiry", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("verification_token", sa.String(length=255), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column(
            "verification_token_expiry", sa.DateTime(timezone=True), nullable=True
        ),
    )
    op.add_column(
        "users",
        sa.Column("refresh_token", sa.String(length=255), nullable=True),
    )

    op.create_unique_constraint("uq_users_google_id", "users", ["google_id"])


def downgrade() -> None:
    op.drop_constraint("uq_users_google_id", "users", type_="unique")
    op.drop_column("users", "refresh_token")
    op.drop_column("users", "verification_token_expiry")
    op.drop_column("users", "verification_token")
    op.drop_column("users", "reset_token_expiry")
    op.drop_column("users", "reset_token")
    op.drop_column("users", "google_id")
    op.drop_column("users", "is_active")
    op.drop_column("users", "is_verified")
    op.drop_column("users", "auth_provider")
    op.drop_column("users", "hashed_password")
    op.execute("DROP TYPE IF EXISTS auth_provider_enum")
