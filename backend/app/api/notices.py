"""Browsing published tender notices, each scored for the logged-in firm.

Notices are public (every firm sees the same ones); the fit score and the
"saved" flag are worked out for the firm in the login token.
"""

from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.api.deps import CurrentUser, DbSession
from app.api.errors import FieldErrors
from app.discovery.fit import as_utc, fit_score
from app.discovery.sources import BANGLADESH
from app.models import CompanyProfile, PastContract, SavedTender, TenderNotice, User
from app.schemas.discovery import (
    MAX_PAGE_SIZE,
    FitReasonOut,
    NoticeCategory,
    NoticeOut,
    NoticePageOut,
    NoticeSort,
)

router = APIRouter(prefix="/api/notices", tags=["discovery"])


def firm_id_of(user: User) -> int:
    if user.firm_id is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User does not belong to a firm")
    return user.firm_id


class FirmView:
    """What is needed to show notices to one firm: its profile, contracts
    and saved notices, loaded once per request."""

    def __init__(self, db: Session, firm_id: int):
        self.profile = db.scalar(select(CompanyProfile).where(CompanyProfile.firm_id == firm_id))
        self.contracts = list(db.scalars(select(PastContract).where(PastContract.firm_id == firm_id)))
        self.saved = {
            row.notice_id: row.id
            for row in db.scalars(select(SavedTender).where(SavedTender.firm_id == firm_id))
        }
        self.now = datetime.now(timezone.utc)

    def notice_out(self, notice: TenderNotice) -> NoticeOut:
        fit = fit_score(notice, self.profile, self.contracts, self.now)
        saved_id = self.saved.get(notice.id)
        return NoticeOut.model_validate(
            {
                **{column: getattr(notice, column) for column in NoticeOut.model_fields if hasattr(notice, column)},
                "deadline": as_utc(notice.deadline),
                "published_at": notice.published_at and as_utc(notice.published_at),
                "fit_score": fit.score,
                "fit_reasons": [FitReasonOut(**vars(reason)) for reason in fit.reasons],
                "is_saved": saved_id is not None,
                "saved_tender_id": saved_id,
            }
        )


def _day_start(day: date) -> datetime:
    """Midnight at the start of `day`, Bangladesh time, as UTC."""
    return datetime.combine(day, time.min, BANGLADESH).astimezone(timezone.utc)


@router.get("", response_model=NoticePageOut)
def list_notices(
    current_user: CurrentUser,
    db: DbSession,
    q: Annotated[str | None, Query(max_length=200, description="Words in the title or procuring entity")] = None,
    category: NoticeCategory | None = None,
    location: Annotated[str | None, Query(max_length=100)] = None,
    min_value: Annotated[Decimal | None, Query(ge=0)] = None,
    max_value: Annotated[Decimal | None, Query(ge=0)] = None,
    deadline_from: date | None = None,
    deadline_to: date | None = None,
    include_closed: bool = False,
    sort: NoticeSort = "deadline",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = 20,
) -> NoticePageOut:
    """Notices matching the filters, one page at a time.

    Closed notices (deadline passed) are left out unless include_closed is
    true. Dates are whole days in Bangladesh time, both ends included.
    """
    view = FirmView(db, firm_id_of(current_user))

    if min_value is not None and max_value is not None and min_value > max_value:
        raise FieldErrors(422, "Validation failed", {"min_value": "The lowest value is above the highest."})
    if deadline_from and deadline_to and deadline_from > deadline_to:
        raise FieldErrors(422, "Validation failed", {"deadline_from": "The start date is after the end date."})

    query: Select = select(TenderNotice)
    if q and q.strip():
        words = q.strip()
        query = query.where(
            or_(
                TenderNotice.title.icontains(words, autoescape=True),
                TenderNotice.procuring_entity.icontains(words, autoescape=True),
            )
        )
    if category:
        query = query.where(TenderNotice.category == category)
    if location and location.strip():
        query = query.where(func.lower(TenderNotice.location) == location.strip().lower())
    # A notice with no stated value cannot be inside a value range.
    if min_value is not None:
        query = query.where(TenderNotice.estimated_value >= min_value)
    if max_value is not None:
        query = query.where(TenderNotice.estimated_value <= max_value)
    if deadline_from:
        query = query.where(TenderNotice.deadline >= _day_start(deadline_from))
    if deadline_to:
        query = query.where(TenderNotice.deadline < _day_start(deadline_to + timedelta(days=1)))
    if not include_closed:
        query = query.where(TenderNotice.deadline > view.now)

    offset = (page - 1) * page_size
    if sort == "fit":
        # The score depends on the firm, so it is worked out here rather
        # than in SQL. Notice lists are small (hundreds), so this is cheap.
        scored = [view.notice_out(notice) for notice in db.scalars(query)]
        scored.sort(key=lambda n: (-n.fit_score, n.deadline, n.id))
        return NoticePageOut(
            items=scored[offset : offset + page_size], total=len(scored), page=page, page_size=page_size
        )

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    order = (
        (TenderNotice.deadline.asc(), TenderNotice.id.asc())
        if sort == "deadline"
        else (TenderNotice.published_at.desc().nulls_last(), TenderNotice.id.desc())
    )
    notices = db.scalars(query.order_by(*order).offset(offset).limit(page_size))
    return NoticePageOut(
        items=[view.notice_out(notice) for notice in notices], total=total, page=page, page_size=page_size
    )


@router.get("/{notice_id}", response_model=NoticeOut)
def get_notice(notice_id: int, current_user: CurrentUser, db: DbSession) -> NoticeOut:
    """One notice with its full fit breakdown, open or closed."""
    view = FirmView(db, firm_id_of(current_user))
    notice = db.get(TenderNotice, notice_id)
    if notice is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")
    return view.notice_out(notice)
