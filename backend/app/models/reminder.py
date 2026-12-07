"""A record of each deadline reminder sent, so none is sent twice."""

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ReminderLog(Base):
    """One reminder sent to one user for one saved tender, `days_before` the deadline."""

    __tablename__ = "reminder_logs"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "saved_tender_id", "days_before", name="uq_reminder_logs_user_saved_days"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    saved_tender_id: Mapped[int] = mapped_column(
        ForeignKey("saved_tenders.id", ondelete="CASCADE"), index=True
    )
    days_before: Mapped[int]
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
