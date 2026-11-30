"""Tender discovery models.

TenderNotice is a published tender advertisement (from e-GP, a newspaper or
an admin's CSV). Notices are shared by every firm. A notice is not an
uploaded PDF: it holds only the headline facts a firm needs to decide
whether a tender is worth a closer look.

SavedTender is one firm's bookmark on a notice, with its own note and a
status the firm moves along as it works on the bid.
"""

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.tender import Tender

# The kinds of procurement in Bangladesh's Public Procurement Rules.
NOTICE_CATEGORIES = ("works", "goods", "services")

# The steps a saved tender can be in. The first one is the default.
SAVED_STATUSES = ("interested", "preparing", "submitted", "not_eligible", "archived")


class TenderNotice(Base):
    """One published tender notice. Not tied to any firm."""

    __tablename__ = "tender_notices"
    # The same reference can appear in two sources (say, e-GP and a CSV), but
    # never twice in one source. The importer relies on this to update a
    # notice instead of adding a copy.
    __table_args__ = (
        UniqueConstraint("source", "source_ref", name="uq_tender_notices_source_source_ref"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)

    # Where the notice came from ("sample", "csv", later "egp"), and its
    # reference there, such as the e-GP tender ID.
    source: Mapped[str] = mapped_column(String(50))
    source_ref: Mapped[str] = mapped_column(String(100))

    title: Mapped[str] = mapped_column(String(500))
    procuring_entity: Mapped[str] = mapped_column(String(255))
    # One of NOTICE_CATEGORIES.
    category: Mapped[str] = mapped_column(String(20), index=True)
    # A district, for example "Sirajganj".
    location: Mapped[str | None] = mapped_column(String(100), index=True)

    # Amounts in plain taka, like the company profile. Empty means the
    # notice does not say; the fit score treats that as "unknown".
    estimated_value: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    required_turnover: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))
    required_experience_years: Mapped[int | None]
    tender_security: Mapped[Decimal | None] = mapped_column(Numeric(18, 2))

    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # The last moment a bid can be submitted.
    deadline: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    # A link to the tender document, when the source gives one.
    document_url: Mapped[str | None] = mapped_column(String(1024))

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class SavedTender(Base):
    """A firm's bookmark on a notice. One per firm and notice."""

    __tablename__ = "saved_tenders"
    # Without this, a double click on "Save" could store the same notice
    # twice for a firm, and the saved list would show it twice.
    __table_args__ = (
        UniqueConstraint("firm_id", "notice_id", name="uq_saved_tenders_firm_id_notice_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    firm_id: Mapped[int] = mapped_column(
        ForeignKey("firms.id", ondelete="CASCADE"), index=True
    )
    notice_id: Mapped[int] = mapped_column(
        ForeignKey("tender_notices.id", ondelete="CASCADE"), index=True
    )
    # One of SAVED_STATUSES.
    status: Mapped[str] = mapped_column(
        String(32), default=SAVED_STATUSES[0], server_default=SAVED_STATUSES[0]
    )
    note: Mapped[str | None] = mapped_column(Text)

    # The uploaded tender made from this notice's document, once the firm
    # has analysed it. If that tender is deleted, the bookmark stays.
    tender_id: Mapped[int | None] = mapped_column(
        ForeignKey("tenders.id", ondelete="SET NULL"), index=True
    )

    saved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    notice: Mapped["TenderNotice"] = relationship()
    tender: Mapped["Tender | None"] = relationship()
