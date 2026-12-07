"""What the public website (the landing page) shows before anyone signs in.

Only published notices, which are public on e-GP anyway: no firm data, no
fit score, nothing a firm saved.
"""

from datetime import datetime, timezone

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import func, select

from app.api.deps import DbSession
from app.discovery.fit import as_utc
from app.models import TenderNotice

router = APIRouter(prefix="/api/public", tags=["public"])

LATEST_COUNT = 6


class PublicNotice(BaseModel):
    id: int
    source: str
    source_ref: str
    title: str
    procuring_entity: str
    category: str
    location: str | None
    deadline: datetime
    published_at: datetime | None


class PublicSummary(BaseModel):
    # Notices whose deadline has not passed.
    open_notices: int
    # Of those, how many came live from e-GP.
    live_egp_notices: int
    # Districts with at least one open notice.
    districts: int
    # The newest open notices.
    latest: list[PublicNotice]


@router.get("/summary", response_model=PublicSummary)
def summary(db: DbSession) -> PublicSummary:
    now = datetime.now(timezone.utc)
    is_open = TenderNotice.deadline > now
    open_count = db.scalar(select(func.count()).select_from(TenderNotice).where(is_open)) or 0
    egp_count = (
        db.scalar(select(func.count()).select_from(TenderNotice).where(is_open, TenderNotice.source == "egp")) or 0
    )
    districts = (
        db.scalar(
            select(func.count(func.distinct(TenderNotice.location))).where(is_open, TenderNotice.location.is_not(None))
        )
        or 0
    )
    latest = db.scalars(
        select(TenderNotice)
        .where(is_open)
        .order_by(TenderNotice.published_at.desc().nulls_last(), TenderNotice.id.desc())
        .limit(LATEST_COUNT)
    ).all()
    return PublicSummary(
        open_notices=open_count,
        live_egp_notices=egp_count,
        districts=districts,
        latest=[
            PublicNotice(
                id=n.id,
                source=n.source,
                source_ref=n.source_ref,
                title=n.title,
                procuring_entity=n.procuring_entity,
                category=n.category,
                location=n.location,
                deadline=as_utc(n.deadline),
                published_at=n.published_at and as_utc(n.published_at),
            )
            for n in latest
        ],
    )
