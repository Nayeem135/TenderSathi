"""A firm's saved tenders: bookmarks on notices with a status and a note.

Firm isolation: the firm always comes from the login token, never from the
request. Every query below is filtered by that firm, and a saved tender of
another firm is answered with the same 404 as one that does not exist, so
guessing ids reveals nothing.
"""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import CurrentUser, DbSession
from app.api.notices import FirmView, firm_id_of
from app.models import SavedTender, TenderNotice
from app.schemas.discovery import (
    SavedSort,
    SavedStatus,
    SavedTenderIn,
    SavedTenderOut,
    SavedTenderPatch,
)

router = APIRouter(prefix="/api/saved-tenders", tags=["discovery"])


def _out(view: FirmView, saved: SavedTender) -> SavedTenderOut:
    return SavedTenderOut(
        id=saved.id,
        notice_id=saved.notice_id,
        status=saved.status,
        note=saved.note,
        tender_id=saved.tender_id,
        saved_at=saved.saved_at,
        updated_at=saved.updated_at,
        notice=view.notice_out(saved.notice),
    )


def _own_saved(db: DbSession, firm_id: int, saved_id: int) -> SavedTender:
    saved = db.get(SavedTender, saved_id)
    if saved is None or saved.firm_id != firm_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved tender not found")
    return saved


@router.post("", response_model=SavedTenderOut, status_code=status.HTTP_201_CREATED)
def save_notice(payload: SavedTenderIn, current_user: CurrentUser, db: DbSession) -> SavedTenderOut:
    firm_id = firm_id_of(current_user)
    if db.get(TenderNotice, payload.notice_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notice not found")

    already = "You have already saved this tender."
    if db.scalar(
        select(SavedTender.id).where(SavedTender.firm_id == firm_id, SavedTender.notice_id == payload.notice_id)
    ):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=already)

    saved = SavedTender(firm_id=firm_id, notice_id=payload.notice_id, note=payload.note)
    db.add(saved)
    try:
        db.commit()
    except IntegrityError:
        # Two saves at the same moment both passed the check above; the
        # unique constraint stopped the second one.
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=already) from None
    db.refresh(saved)
    return _out(FirmView(db, firm_id), saved)


@router.get("", response_model=list[SavedTenderOut])
def list_saved(
    current_user: CurrentUser,
    db: DbSession,
    # Named status_ here so it does not hide FastAPI's `status` module; the
    # query parameter is still ?status=.
    status_: Annotated[SavedStatus | None, Query(alias="status")] = None,
    sort: SavedSort = "deadline",
) -> list[SavedTenderOut]:
    firm_id = firm_id_of(current_user)
    query = select(SavedTender).join(SavedTender.notice).where(SavedTender.firm_id == firm_id)
    if status_:
        query = query.where(SavedTender.status == status_)
    query = query.order_by(
        *(
            (TenderNotice.deadline.asc(), SavedTender.id.asc())
            if sort == "deadline"
            else (SavedTender.saved_at.desc(), SavedTender.id.desc())
        )
    )
    view = FirmView(db, firm_id)
    return [_out(view, saved) for saved in db.scalars(query)]


@router.patch("/{saved_id}", response_model=SavedTenderOut)
def update_saved(
    saved_id: int, payload: SavedTenderPatch, current_user: CurrentUser, db: DbSession
) -> SavedTenderOut:
    firm_id = firm_id_of(current_user)
    saved = _own_saved(db, firm_id, saved_id)
    # Only the fields that were sent; a note sent as null clears it.
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(saved, field, value)
    db.commit()
    db.refresh(saved)
    return _out(FirmView(db, firm_id), saved)


@router.delete("/{saved_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved(saved_id: int, current_user: CurrentUser, db: DbSession) -> None:
    """Removes the bookmark only. The notice, and any tender analysed from
    it, stay."""
    saved = _own_saved(db, firm_id_of(current_user), saved_id)
    db.delete(saved)
    db.commit()
