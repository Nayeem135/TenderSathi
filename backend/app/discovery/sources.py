"""Where published tender notices come from.

Every source has one method, fetch(), which returns the notices it knows
about as NoticeData. The importer (importer.py) stores them. Adding a new
source means writing one new class; nothing else changes.

There is no live scraping yet. Two sources exist:

- SampleSource: ~30 realistic sample notices from app/data/sample_notices.json,
  for demos and tests.
- CsvSource: a CSV file an admin prepares, for example from notices copied
  out of newspapers or the e-GP site by hand.
"""

import csv
import json
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Protocol

from app.models import NOTICE_CATEGORIES

# Bangladesh Standard Time. Bangladesh has no daylight saving, so a fixed
# offset is exact, and it needs no time-zone database (Windows has none).
BANGLADESH = timezone(timedelta(hours=6), "BST")

SAMPLE_FILE = Path(__file__).resolve().parents[1] / "data" / "sample_notices.json"


@dataclass(frozen=True)
class NoticeData:
    """One notice as a source gives it, before it is stored."""

    source: str
    source_ref: str
    title: str
    procuring_entity: str
    category: str
    deadline: datetime
    location: str | None = None
    estimated_value: Decimal | None = None
    required_turnover: Decimal | None = None
    required_experience_years: int | None = None
    tender_security: Decimal | None = None
    published_at: datetime | None = None
    document_url: str | None = None


class NoticeSource(Protocol):
    """Anything with a fetch() that returns notices is a source."""

    def fetch(self) -> list[NoticeData]: ...


class SourceError(Exception):
    """A source could not be read. The message says which row and why."""


# ---- shared checks -----------------------------------------------------------


def _text(value: object, field: str, where: str, *, required: bool = True, limit: int = 255) -> str | None:
    text = str(value).strip() if value is not None else ""
    if not text:
        if required:
            raise SourceError(f"{where}: {field} is required")
        return None
    if len(text) > limit:
        raise SourceError(f"{where}: {field} is longer than {limit} characters")
    return text


def _money(value: object, field: str, where: str) -> Decimal | None:
    if value is None or str(value).strip() == "":
        return None
    try:
        amount = Decimal(str(value).replace(",", "").strip())
    except InvalidOperation:
        raise SourceError(f"{where}: {field} must be an amount in taka, got {value!r}") from None
    if amount < 0:
        raise SourceError(f"{where}: {field} cannot be negative")
    return amount


def _whole(value: object, field: str, where: str) -> int | None:
    if value is None or str(value).strip() == "":
        return None
    try:
        number = int(str(value).strip())
    except ValueError:
        raise SourceError(f"{where}: {field} must be a whole number, got {value!r}") from None
    if number < 0:
        raise SourceError(f"{where}: {field} cannot be negative")
    return number


def _category(value: object, where: str) -> str:
    category = (str(value or "")).strip().lower()
    if category not in NOTICE_CATEGORIES:
        raise SourceError(f"{where}: category must be one of {', '.join(NOTICE_CATEGORIES)}")
    return category


def _url(value: object, where: str) -> str | None:
    url = _text(value, "document_url", where, required=False, limit=1024)
    if url and not url.lower().startswith(("https://", "http://")):
        raise SourceError(f"{where}: document_url must start with http:// or https://")
    return url


def _moment(value: object, field: str, where: str, *, required: bool) -> datetime | None:
    """ISO date or date-time. A plain date means noon; no zone means Bangladesh time."""
    text = str(value or "").strip()
    if not text:
        if required:
            raise SourceError(f"{where}: {field} is required")
        return None
    try:
        moment = (
            datetime.combine(date.fromisoformat(text), time(12, 0))
            if len(text) == 10
            else datetime.fromisoformat(text)
        )
    except ValueError:
        raise SourceError(f"{where}: {field} must be a date like 2026-12-15 or 2026-12-15T12:00") from None
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=BANGLADESH)
    return moment.astimezone(timezone.utc)


# ---- the sample file ---------------------------------------------------------


class SampleSource:
    """The sample notices. Their dates are counted from `now` (default: the
    moment of import), so a demo always has open, closing-soon and closed
    notices however long after this was written it is run."""

    name = "sample"

    def __init__(self, path: Path = SAMPLE_FILE, now: datetime | None = None):
        self.path = path
        self.now = now

    def fetch(self) -> list[NoticeData]:
        now = (self.now or datetime.now(timezone.utc)).astimezone(BANGLADESH)
        rows = json.loads(self.path.read_text(encoding="utf-8"))["notices"]
        notices = []
        for number, row in enumerate(rows, start=1):
            where = f"{self.path.name} notice {number}"
            # Whole days, published at 09:00 and closing at 12:00, so importing
            # again on the same day finds nothing changed.
            closing_day = (now + timedelta(days=int(row["deadline_in_days"]))).date()
            published_day = (now - timedelta(days=int(row["published_days_ago"]))).date()
            notices.append(
                NoticeData(
                    source=self.name,
                    source_ref=_text(row.get("source_ref"), "source_ref", where, limit=100),
                    title=_text(row.get("title"), "title", where, limit=500),
                    procuring_entity=_text(row.get("procuring_entity"), "procuring_entity", where),
                    category=_category(row.get("category"), where),
                    location=_text(row.get("location"), "location", where, required=False, limit=100),
                    estimated_value=_money(row.get("estimated_value"), "estimated_value", where),
                    required_turnover=_money(row.get("required_turnover"), "required_turnover", where),
                    required_experience_years=_whole(
                        row.get("required_experience_years"), "required_experience_years", where
                    ),
                    tender_security=_money(row.get("tender_security"), "tender_security", where),
                    published_at=datetime.combine(published_day, time(9, 0), BANGLADESH).astimezone(timezone.utc),
                    deadline=datetime.combine(closing_day, time(12, 0), BANGLADESH).astimezone(timezone.utc),
                    document_url=_url(row.get("document_url"), where),
                )
            )
        return notices


# ---- a CSV file from an admin -----------------------------------------------


class CsvSource:
    """Notices from a CSV file with a header row.

    Required columns: source_ref, title, procuring_entity, category, deadline.
    Optional: location, estimated_value, required_turnover,
    required_experience_years, tender_security, published_at, document_url.

    Amounts are plain taka (commas allowed). Dates are ISO, e.g. 2026-12-15
    or 2026-12-15T12:00; without a zone they are Bangladesh time. The whole
    file is checked first, so a bad row stops the import before anything is
    stored, and the error names the row.
    """

    REQUIRED = ("source_ref", "title", "procuring_entity", "category", "deadline")

    def __init__(self, path: Path, name: str = "csv"):
        self.path = Path(path)
        self.name = name

    def fetch(self) -> list[NoticeData]:
        with self.path.open(newline="", encoding="utf-8-sig") as handle:
            reader = csv.DictReader(handle)
            missing = [column for column in self.REQUIRED if column not in (reader.fieldnames or [])]
            if missing:
                raise SourceError(f"{self.path.name}: missing column(s): {', '.join(missing)}")
            notices = []
            # Row 1 is the header, so data starts on row 2, as a spreadsheet shows it.
            for number, row in enumerate(reader, start=2):
                where = f"{self.path.name} row {number}"
                notices.append(
                    NoticeData(
                        source=self.name,
                        source_ref=_text(row.get("source_ref"), "source_ref", where, limit=100),
                        title=_text(row.get("title"), "title", where, limit=500),
                        procuring_entity=_text(row.get("procuring_entity"), "procuring_entity", where),
                        category=_category(row.get("category"), where),
                        location=_text(row.get("location"), "location", where, required=False, limit=100),
                        estimated_value=_money(row.get("estimated_value"), "estimated_value", where),
                        required_turnover=_money(row.get("required_turnover"), "required_turnover", where),
                        required_experience_years=_whole(
                            row.get("required_experience_years"), "required_experience_years", where
                        ),
                        tender_security=_money(row.get("tender_security"), "tender_security", where),
                        published_at=_moment(row.get("published_at"), "published_at", where, required=False),
                        deadline=_moment(row.get("deadline"), "deadline", where, required=True),
                        document_url=_url(row.get("document_url"), where),
                    )
                )
        return notices


# ---- e-GP (not built) ----------------------------------------------------------

# TODO: an EgpSource that reads published notices from the national e-GP
# system (https://www.eprocure.gov.bd).
#
# Before collecting any data from e-GP automatically, check its terms of use
# and robots.txt, and ask CPTU (the Central Procurement Technical Unit, which
# runs e-GP) whether automated collection is allowed or whether an official
# feed or API exists. Until that is confirmed, notices from e-GP should be
# entered by hand through a CSV and CsvSource.
#
# If it is allowed, an EgpSource only needs a fetch() returning NoticeData
# with source="egp" and source_ref set to the e-GP tender ID; the importer
# and everything after it work unchanged.
