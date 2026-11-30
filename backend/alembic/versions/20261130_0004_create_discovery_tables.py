"""create tender_notices and saved_tenders

Revision ID: 0004
Revises: 0003
Create Date: 2026-11-30
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tender_notices",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("source", sa.String(length=50), nullable=False),
        sa.Column("source_ref", sa.String(length=100), nullable=False),
        sa.Column("title", sa.String(length=500), nullable=False),
        sa.Column("procuring_entity", sa.String(length=255), nullable=False),
        sa.Column("category", sa.String(length=20), nullable=False),
        sa.Column("location", sa.String(length=100), nullable=True),
        sa.Column("estimated_value", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("required_turnover", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("required_experience_years", sa.Integer(), nullable=True),
        sa.Column("tender_security", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("document_url", sa.String(length=1024), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tender_notices")),
        # One row per reference within a source; the importer upserts on this.
        sa.UniqueConstraint("source", "source_ref", name="uq_tender_notices_source_source_ref"),
    )
    # The Discover page filters on these three.
    op.create_index(op.f("ix_tender_notices_deadline"), "tender_notices", ["deadline"], unique=False)
    op.create_index(op.f("ix_tender_notices_category"), "tender_notices", ["category"], unique=False)
    op.create_index(op.f("ix_tender_notices_location"), "tender_notices", ["location"], unique=False)

    op.create_table(
        "saved_tenders",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("firm_id", sa.Integer(), nullable=False),
        sa.Column("notice_id", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=32), server_default="interested", nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("tender_id", sa.Integer(), nullable=True),
        sa.Column(
            "saved_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["firm_id"], ["firms.id"], name=op.f("fk_saved_tenders_firm_id_firms"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["notice_id"],
            ["tender_notices.id"],
            name=op.f("fk_saved_tenders_notice_id_tender_notices"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["tender_id"],
            ["tenders.id"],
            name=op.f("fk_saved_tenders_tender_id_tenders"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_saved_tenders")),
        # A firm can save a notice only once.
        sa.UniqueConstraint("firm_id", "notice_id", name="uq_saved_tenders_firm_id_notice_id"),
    )
    op.create_index(op.f("ix_saved_tenders_firm_id"), "saved_tenders", ["firm_id"], unique=False)
    op.create_index(op.f("ix_saved_tenders_notice_id"), "saved_tenders", ["notice_id"], unique=False)
    op.create_index(op.f("ix_saved_tenders_tender_id"), "saved_tenders", ["tender_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_saved_tenders_tender_id"), table_name="saved_tenders")
    op.drop_index(op.f("ix_saved_tenders_notice_id"), table_name="saved_tenders")
    op.drop_index(op.f("ix_saved_tenders_firm_id"), table_name="saved_tenders")
    op.drop_table("saved_tenders")
    op.drop_index(op.f("ix_tender_notices_location"), table_name="tender_notices")
    op.drop_index(op.f("ix_tender_notices_category"), table_name="tender_notices")
    op.drop_index(op.f("ix_tender_notices_deadline"), table_name="tender_notices")
    op.drop_table("tender_notices")
