"""Live tender notices from Bangladesh's national e-GP system.

    from app.discovery.egp import EgpSource
    notices = EgpSource(max_pages=2).fetch()

What was checked before building this (December 2026):

- e-GP's Terms and Conditions and its Disclaimer and Privacy Policy
  (https://www.eprocure.gov.bd/TermsNConditions.jsp, /PrivacyPolicy.jsp) have
  no clause against reading the public pages automatically. They ask that
  the system is used lawfully and in a way that does not "restrict or
  inhibit the use of the system by any third party", and they say the
  portal's materials are copyrighted to BPPA.
- robots.txt answers 401, so there is no published crawling policy.
- The official RSS feeds (/RSS/DailyTender.xml, /RSS/WeeklyTender.xml)
  answer 404, so there is no working feed to use instead.

So this source reads only the public "All tenders" list that anyone can
open without logging in (https://www.eprocure.gov.bd/resources/common/AllTenders.jsp),
and keeps the load light: a handful of pages per import, one request at a
time, a pause between requests, and a User-Agent that names the app. It
stores only the headline facts of each notice and links back to e-GP for
the full notice, so e-GP stays the place where the tender is read and bid.
If BPPA publishes an API or a working feed, switch this source to it.

Every notice has source="egp" and source_ref set to the e-GP tender ID, so
importing again updates notices instead of copying them.
"""

import re
import time as time_module
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser

import httpx

from app.discovery.sources import BANGLADESH, NoticeData, SourceError

BASE_URL = "https://www.eprocure.gov.bd"
LIST_URL = f"{BASE_URL}/TenderDetailsServlet"
VIEW_URL = f"{BASE_URL}/resources/common/ViewTender.jsp?id={{id}}&h=t"
USER_AGENT = "TenderSathi/1.0 (tender discovery for small firms; reads the public tender list)"

# The 64 districts, spelt as in the Discover filter (frontend/src/discovery.ts),
# with the other spellings e-GP notices use.
DISTRICTS = {
    "Bagerhat": [], "Bandarban": [], "Barguna": [], "Barishal": ["Barisal"], "Bhola": [],
    "Bogura": ["Bogra"], "Brahmanbaria": ["B.Baria"], "Chandpur": [],
    "Chapai Nawabganj": ["Chapainawabganj", "Chapai-Nawabganj", "Nawabganj"],
    "Chattogram": ["Chittagong"], "Chuadanga": [], "Cox's Bazar": ["Coxs Bazar", "Cox’s Bazar", "Coxsbazar"],
    "Cumilla": ["Comilla"], "Dhaka": [], "Dinajpur": [], "Faridpur": [], "Feni": [],
    "Gaibandha": [], "Gazipur": [], "Gopalganj": [], "Habiganj": ["Hobiganj"], "Jamalpur": [],
    "Jashore": ["Jessore"], "Jhalokati": ["Jhalokathi", "Jhalakathi"], "Jhenaidah": ["Jhenaidaha"],
    "Joypurhat": ["Jaipurhat"], "Khagrachhari": ["Khagrachari"], "Khulna": [], "Kishoreganj": [],
    "Kurigram": [], "Kushtia": [], "Lakshmipur": ["Laxmipur"], "Lalmonirhat": [], "Madaripur": [],
    "Magura": [], "Manikganj": [], "Meherpur": [], "Moulvibazar": ["Moulvi Bazar", "Maulvibazar"],
    "Munshiganj": [], "Mymensingh": [], "Naogaon": [], "Narail": [], "Narayanganj": [],
    "Narsingdi": ["Narshingdi"], "Natore": [], "Netrokona": ["Netrakona"], "Nilphamari": [],
    "Noakhali": [], "Pabna": [], "Panchagarh": [], "Patuakhali": [], "Pirojpur": [], "Rajbari": [],
    "Rajshahi": [], "Rangamati": [], "Rangpur": [], "Satkhira": [], "Shariatpur": [], "Sherpur": [],
    "Sirajganj": [], "Sunamganj": [], "Sylhet": [], "Tangail": [], "Thakurgaon": [],
}
_DISTRICT_PATTERNS = [
    (name, re.compile(r"\b" + re.escape(spelling) + r"\b", re.IGNORECASE))
    for name, others in DISTRICTS.items()
    for spelling in [name, *others]
]

_CATEGORIES = {"goods": "goods", "works": "works", "service": "services", "services": "services"}


def find_district(*texts: str) -> str | None:
    """The first district named in the texts, checked in order (office first)."""
    for text in texts:
        for name, pattern in _DISTRICT_PATTERNS:
            if pattern.search(text):
                return name
    return None


class _RowParser(HTMLParser):
    """Collects the table rows of the list as lists of cell texts.

    <br> and the end of a <p> become line breaks, so a cell like
    "1383094,<br/>e-GP/RangaW-28,<br/>Live" reads as three lines.
    """

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.rows: list[list[str]] = []
        self.total_pages: int | None = None
        self._row: list[str] | None = None
        self._cell: list[str] | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "tr":
            self._row = []
        elif tag == "td" and self._row is not None:
            self._cell = []
        elif tag == "br" and self._cell is not None:
            self._cell.append("\n")
        elif tag == "input":
            values = dict(attrs)
            if values.get("id") == "totalPages" and (values.get("value") or "").isdigit():
                self.total_pages = int(values["value"])

    def handle_endtag(self, tag: str) -> None:
        if tag == "p" and self._cell is not None:
            self._cell.append("\n")
        elif tag == "td" and self._row is not None and self._cell is not None:
            self._row.append("".join(self._cell))
            self._cell = None
        elif tag == "tr" and self._row is not None:
            if self._row:
                self.rows.append(self._row)
            self._row = None

    def handle_data(self, data: str) -> None:
        if self._cell is not None:
            self._cell.append(data)


def _lines(cell: str) -> list[str]:
    """The non-empty lines of a cell, without the trailing commas e-GP adds."""
    lines = (re.sub(r"\s+", " ", unescape(line)).strip().rstrip(",").strip() for line in cell.split("\n"))
    return [line for line in lines if line]


def _when(text: str) -> datetime:
    """'21-Dec-2026 16:15' in Bangladesh time, as UTC."""
    return datetime.strptime(text.strip(), "%d-%b-%Y %H:%M").replace(tzinfo=BANGLADESH).astimezone(timezone.utc)


def parse_row(cells: list[str]) -> NoticeData:
    """One row of the e-GP list. Raises ValueError when it is not a notice row.

    Columns: serial | tender ID, reference, status | category, title |
    ministry, division, agency, office | type, method | published, closing.
    """
    if len(cells) < 6:
        raise ValueError(f"expected 6 columns, got {len(cells)}")
    ids, nature, entity, dates = _lines(cells[1]), _lines(cells[2]), _lines(cells[3]), _lines(cells[5])
    if not ids or not ids[0].isdigit():
        raise ValueError("no tender ID")
    tender_id = ids[0]
    if len(nature) < 2:
        raise ValueError(f"tender {tender_id}: no title")
    category_word = nature[0].split()[0].lower() if nature[0] else ""
    category = _CATEGORIES.get(category_word)
    if category is None:
        raise ValueError(f"tender {tender_id}: unknown category {nature[0]!r}")
    title = " ".join(nature[1:])
    if len(dates) < 2:
        raise ValueError(f"tender {tender_id}: no closing date")
    if not entity:
        raise ValueError(f"tender {tender_id}: no procuring entity")

    # The office is the last line ("Workshop Division, Rangamati"); the
    # agency above it names who is buying ("Roads & Highways Department").
    office = entity[-1]
    agency = entity[-2] if len(entity) >= 3 else None
    procuring_entity = f"{agency}, {office}" if agency else office

    return NoticeData(
        source="egp",
        source_ref=tender_id,
        title=title[:500],
        procuring_entity=procuring_entity[:255],
        category=category,
        location=find_district(office, title, " ".join(entity)),
        published_at=_when(dates[0]),
        deadline=_when(dates[1]),
        document_url=VIEW_URL.format(id=tender_id),
    )


def parse_page(html: str) -> tuple[list[NoticeData], int | None, list[str]]:
    """The notices on one page, the total page count, and rows that were skipped."""
    parser = _RowParser()
    parser.feed(html)
    parser.close()
    notices: list[NoticeData] = []
    skipped: list[str] = []
    for cells in parser.rows:
        try:
            notices.append(parse_row(cells))
        except ValueError as exc:
            skipped.append(str(exc))
    return notices, parser.total_pages, skipped


class EgpSource:
    """Live notices ("viewType=Live") from e-GP's public tender list, newest first."""

    name = "egp"

    def __init__(
        self,
        max_pages: int = 4,
        page_size: int = 50,
        delay: float = 2.0,
        client: httpx.Client | None = None,
    ):
        self.max_pages = max_pages
        self.page_size = page_size
        self.delay = delay
        self._client = client
        # Rows that could not be read, kept so the import can report them.
        self.skipped: list[str] = []

    def _form(self, page: int) -> dict[str, str]:
        fields = (
            "departmentId office procNature budgetType procType procMethod tenderId refNo "
            "pubDtFrm pubDtTo closeDtFrm closeDtTo cpvCategory isFrame"
        ).split()
        return {
            "funName": "AllTenders",
            "viewType": "Live",
            **{field: "" for field in fields},
            "pageNo": str(page),
            "size": str(self.page_size),
            "h": "t",
        }

    def fetch(self) -> list[NoticeData]:
        client = self._client or httpx.Client(
            headers={"User-Agent": USER_AGENT}, timeout=60, follow_redirects=True
        )
        notices: dict[str, NoticeData] = {}
        self.skipped = []
        try:
            page = 1
            while page <= self.max_pages:
                if page > 1 and self.delay:
                    time_module.sleep(self.delay)
                try:
                    response = client.post(LIST_URL, data=self._form(page))
                    response.raise_for_status()
                except httpx.HTTPError as exc:
                    raise SourceError(f"e-GP page {page} could not be read: {exc}") from exc
                found, total_pages, skipped = parse_page(response.text)
                self.skipped += [f"page {page}: {reason}" for reason in skipped]
                # A notice can move between pages while they are read; keep one.
                for notice in found:
                    notices.setdefault(notice.source_ref, notice)
                if not found or (total_pages is not None and page >= total_pages):
                    break
                page += 1
        finally:
            if self._client is None:
                client.close()
        if not notices and self.skipped:
            raise SourceError(f"e-GP answered, but no notice could be read: {self.skipped[0]}")
        return list(notices.values())
