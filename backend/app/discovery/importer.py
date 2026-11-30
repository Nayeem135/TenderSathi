"""Stores notices from a source, updating the ones already stored.

A notice is identified by (source, source_ref), the same pair the database
keeps unique. Importing a notice that is already there updates it (a
corrected deadline, say) instead of adding a copy, so running an import
twice changes nothing the second time.
"""

from dataclasses import asdict, dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.discovery.fit import as_utc
from app.discovery.sources import NoticeData, SourceError
from app.models import TenderNotice


def _same(stored: object, incoming: object) -> bool:
    # Times read back from SQLite have no zone; they are stored as UTC.
    if isinstance(stored, datetime) and isinstance(incoming, datetime):
        return as_utc(stored) == as_utc(incoming)
    return stored == incoming


@dataclass
class ImportResult:
    created: int = 0
    updated: int = 0
    unchanged: int = 0

    def __str__(self) -> str:
        return f"{self.created} created, {self.updated} updated, {self.unchanged} unchanged"


def import_notices(db: Session, notices: list[NoticeData]) -> ImportResult:
    """Upsert the notices by (source, source_ref) in one transaction."""
    seen: set[tuple[str, str]] = set()
    for notice in notices:
        key = (notice.source, notice.source_ref)
        if key in seen:
            raise SourceError(f"{notice.source_ref} appears twice in the {notice.source} import")
        seen.add(key)

    result = ImportResult()
    for notice in notices:
        values = asdict(notice)
        existing = db.scalar(
            select(TenderNotice).where(
                TenderNotice.source == notice.source,
                TenderNotice.source_ref == notice.source_ref,
            )
        )
        if existing is None:
            db.add(TenderNotice(**values))
            result.created += 1
            continue
        changed = False
        for field, value in values.items():
            if not _same(getattr(existing, field), value):
                setattr(existing, field, value)
                changed = True
        if changed:
            result.updated += 1
        else:
            result.unchanged += 1
    db.commit()
    return result
