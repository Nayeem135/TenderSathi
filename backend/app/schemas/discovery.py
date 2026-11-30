"""Request and response shapes for tender discovery and saved tenders."""

from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models import NOTICE_CATEGORIES, SAVED_STATUSES

NoticeCategory = Literal["works", "goods", "services"]
SavedStatus = Literal["interested", "preparing", "submitted", "not_eligible", "archived"]
NoticeSort = Literal["deadline", "fit", "newest"]
SavedSort = Literal["deadline", "saved_at"]

# Kept in step with the model constants, so a status added in one place
# cannot silently be refused in the other.
assert set(NoticeCategory.__args__) == set(NOTICE_CATEGORIES)
assert set(SavedStatus.__args__) == set(SAVED_STATUSES)

MAX_NOTE_LENGTH = 1000
MAX_PAGE_SIZE = 50


class FitReasonOut(BaseModel):
    rule: str
    status: Literal["met", "not_met", "unknown"]
    message: str


class NoticeOut(BaseModel):
    """A notice as one firm sees it: with its fit score and saved state."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    source: str
    source_ref: str
    title: str
    procuring_entity: str
    category: NoticeCategory
    location: str | None
    estimated_value: Decimal | None
    required_turnover: Decimal | None
    required_experience_years: int | None
    tender_security: Decimal | None
    published_at: datetime | None
    deadline: datetime
    document_url: str | None

    fit_score: int
    fit_reasons: list[FitReasonOut]
    is_saved: bool
    # The firm's saved tender for this notice, so the frontend can unsave it.
    saved_tender_id: int | None


class NoticePageOut(BaseModel):
    items: list[NoticeOut]
    total: int
    page: int
    page_size: int


def _clean_note(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    return value or None


class SavedTenderIn(BaseModel):
    notice_id: int
    note: str | None = Field(default=None, max_length=MAX_NOTE_LENGTH)

    @field_validator("note")
    @classmethod
    def _tidy_note(cls, value: str | None) -> str | None:
        return _clean_note(value)


class SavedTenderPatch(BaseModel):
    """Only the fields sent are changed. A note of null or "" clears it."""

    status: SavedStatus | None = None
    note: str | None = Field(default=None, max_length=MAX_NOTE_LENGTH)

    @field_validator("note")
    @classmethod
    def _tidy_note(cls, value: str | None) -> str | None:
        return _clean_note(value)

    @field_validator("status")
    @classmethod
    def _status_not_null(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Status cannot be empty")
        return value


class SavedTenderOut(BaseModel):
    id: int
    notice_id: int
    status: SavedStatus
    note: str | None
    tender_id: int | None
    saved_at: datetime
    updated_at: datetime
    notice: NoticeOut
