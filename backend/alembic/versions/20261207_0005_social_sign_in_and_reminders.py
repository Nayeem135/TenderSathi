"""social sign-in ids, reminder preference and reminder_logs

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-07
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("google_sub", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("apple_sub", sa.String(length=255), nullable=True))
    op.add_column(
        "users",
        sa.Column("email_reminders", sa.Boolean(), server_default=sa.true(), nullable=False),
    )
    op.create_unique_constraint(op.f("uq_users_google_sub"), "users", ["google_sub"])
    op.create_unique_constraint(op.f("uq_users_apple_sub"), "users", ["apple_sub"])

    op.create_table(
        "reminder_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("saved_tender_id", sa.Integer(), nullable=False),
        sa.Column("days_before", sa.Integer(), nullable=False),
        sa.Column(
            "sent_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_reminder_logs_user_id_users"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["saved_tender_id"],
            ["saved_tenders.id"],
            name=op.f("fk_reminder_logs_saved_tender_id_saved_tenders"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_reminder_logs")),
        # One reminder per user, saved tender and threshold.
        sa.UniqueConstraint(
            "user_id", "saved_tender_id", "days_before", name="uq_reminder_logs_user_saved_days"
        ),
    )
    op.create_index(op.f("ix_reminder_logs_user_id"), "reminder_logs", ["user_id"], unique=False)
    op.create_index(
        op.f("ix_reminder_logs_saved_tender_id"), "reminder_logs", ["saved_tender_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_reminder_logs_saved_tender_id"), table_name="reminder_logs")
    op.drop_index(op.f("ix_reminder_logs_user_id"), table_name="reminder_logs")
    op.drop_table("reminder_logs")
    op.drop_constraint(op.f("uq_users_apple_sub"), "users", type_="unique")
    op.drop_constraint(op.f("uq_users_google_sub"), "users", type_="unique")
    op.drop_column("users", "email_reminders")
    op.drop_column("users", "apple_sub")
    op.drop_column("users", "google_sub")
