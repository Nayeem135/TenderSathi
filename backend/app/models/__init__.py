"""Import every model here so Alembic autogenerate sees it."""

from app.models.company import CompanyProfile, PastContract
from app.models.discovery import NOTICE_CATEGORIES, SAVED_STATUSES, SavedTender, TenderNotice
from app.models.firm import Firm
from app.models.reminder import ReminderLog
from app.models.stored_file import StoredFile
from app.models.tender import Condition, EligibilityResult, Tender
from app.models.user import User

__all__ = [
    "CompanyProfile",
    "Condition",
    "EligibilityResult",
    "Firm",
    "NOTICE_CATEGORIES",
    "PastContract",
    "ReminderLog",
    "SAVED_STATUSES",
    "SavedTender",
    "StoredFile",
    "Tender",
    "TenderNotice",
    "User",
]
