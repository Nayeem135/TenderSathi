from datetime import datetime

from sqlalchemy import DateTime, LargeBinary, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class StoredFile(Base):
    """A copy of an uploaded PDF, kept in the database when
    STORE_FILES_IN_DB is on (see app/services/tender_storage.py)."""

    __tablename__ = "stored_files"

    # The same relative path as Tender.file_path, e.g. tenders/3/ab12....pdf
    path: Mapped[str] = mapped_column(String(512), primary_key=True)
    content: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
