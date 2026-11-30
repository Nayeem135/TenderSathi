"""The fit score: how well a published notice suits a firm, from 0 to 100.

Four rules, 25 points each when met:

  turnover           the firm's annual turnover >= the notice's requirement
  experience         the firm's years of experience >= the notice's requirement
  similar_contracts  the firm has a past contract in the notice's category
  deadline           the deadline has not passed

Every rule answers "met", "not_met" or "unknown". "unknown" is used when
either side is missing the figure (the notice does not state a turnover
requirement, or the firm has not entered its turnover). It scores nothing:
a missing figure is never guessed to be a pass, because a firm that bids on
a tender it does not qualify for loses its tender security and its time.

Why rules and not AI: the score is shown on every notice in a list, so it
must be instant, free, the same every time, and explainable in one
sentence per rule. These four checks compare numbers that are already
stored as numbers, which rules do exactly. The AI is kept for the part that
needs it: reading the free text of a full tender document (app/ai).
"""

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal

from app.models import CompanyProfile, PastContract, TenderNotice

MET = "met"
NOT_MET = "not_met"
UNKNOWN = "unknown"

POINTS_PER_RULE = 25


@dataclass(frozen=True)
class FitReason:
    rule: str  # turnover, experience, similar_contracts or deadline
    status: str  # met, not_met or unknown
    message: str


@dataclass(frozen=True)
class FitResult:
    score: int  # 0 to 100
    reasons: list[FitReason]


def lakh_crore(amount: Decimal) -> str:
    """30000000 -> "3 crore", 7500000 -> "75 lakh", the way tenders write amounts."""
    def short(value: Decimal) -> str:
        return f"{value.quantize(Decimal('0.01')).normalize():f}"

    if amount >= 10_000_000:
        return f"Tk {short(amount / 10_000_000)} crore"
    if amount >= 100_000:
        return f"Tk {short(amount / 100_000)} lakh"
    return f"Tk {short(amount)}"


def contract_category(contract_type: str | None) -> str:
    """The procurement category of a past contract, from its free-text type.

    Mentions of supply or equipment count as goods, consultancy or services
    as services, and everything else as works, which is what construction
    firms mostly record.
    """
    text = (contract_type or "").lower()
    if any(word in text for word in ("supply", "goods", "equipment", "procure")):
        return "goods"
    if any(word in text for word in ("consult", "service", "design", "supervis")):
        return "services"
    return "works"


def as_utc(moment: datetime) -> datetime:
    """SQLite gives back times without a zone; they are stored as UTC."""
    return moment if moment.tzinfo else moment.replace(tzinfo=timezone.utc)


def _turnover(notice: TenderNotice, profile: CompanyProfile | None) -> FitReason:
    if notice.required_turnover is None:
        return FitReason("turnover", UNKNOWN, "The notice does not state a turnover requirement.")
    if profile is None or profile.annual_turnover is None:
        return FitReason("turnover", UNKNOWN, "Add your annual turnover to the profile to check this.")
    met = profile.annual_turnover >= notice.required_turnover
    return FitReason(
        "turnover",
        MET if met else NOT_MET,
        f"Turnover {lakh_crore(profile.annual_turnover)} against "
        f"{lakh_crore(notice.required_turnover)} required.",
    )


def _experience(notice: TenderNotice, profile: CompanyProfile | None) -> FitReason:
    required = notice.required_experience_years
    if required is None:
        return FitReason("experience", UNKNOWN, "The notice does not state the years of experience needed.")
    if profile is None or profile.years_of_experience is None:
        return FitReason("experience", UNKNOWN, "Add your years of experience to the profile to check this.")
    years = profile.years_of_experience
    return FitReason(
        "experience",
        MET if years >= required else NOT_MET,
        f"{years} years of experience against {required} required.",
    )


def _similar_contracts(notice: TenderNotice, contracts: list[PastContract]) -> FitReason:
    if not contracts:
        return FitReason("similar_contracts", UNKNOWN, "No past contracts are recorded yet.")
    similar = sum(1 for c in contracts if contract_category(c.type) == notice.category)
    if similar == 0:
        return FitReason(
            "similar_contracts", NOT_MET, f"None of your past contracts are {notice.category} contracts."
        )
    plural = "" if similar == 1 else "s"
    return FitReason(
        "similar_contracts", MET, f"{similar} past {notice.category} contract{plural} on record."
    )


def _deadline(notice: TenderNotice, now: datetime) -> FitReason:
    if as_utc(notice.deadline) > now:
        return FitReason("deadline", MET, "Still open for bids.")
    return FitReason("deadline", NOT_MET, "The deadline has passed.")


def fit_score(
    notice: TenderNotice,
    profile: CompanyProfile | None,
    contracts: list[PastContract],
    now: datetime | None = None,
) -> FitResult:
    """Score one notice for one firm. `now` is passed in by tests."""
    now = now or datetime.now(timezone.utc)
    reasons = [
        _turnover(notice, profile),
        _experience(notice, profile),
        _similar_contracts(notice, contracts),
        _deadline(notice, now),
    ]
    score = POINTS_PER_RULE * sum(1 for reason in reasons if reason.status == MET)
    return FitResult(score=score, reasons=reasons)
