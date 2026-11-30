"""Every fit-score rule, including the cases where data is missing."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.discovery.fit import MET, NOT_MET, UNKNOWN, contract_category, fit_score, lakh_crore
from app.models import CompanyProfile, PastContract, TenderNotice

NOW = datetime(2026, 12, 1, 6, 0, tzinfo=timezone.utc)


def notice(**overrides) -> TenderNotice:
    fields = dict(
        source="sample",
        source_ref="eGP-1",
        title="Road works",
        procuring_entity="LGED",
        category="works",
        required_turnover=Decimal("30000000"),
        required_experience_years=5,
        deadline=NOW + timedelta(days=10),
    )
    fields.update(overrides)
    return TenderNotice(**fields)


def profile(**overrides) -> CompanyProfile:
    fields = dict(firm_id=1, annual_turnover=Decimal("42000000"), years_of_experience=8)
    fields.update(overrides)
    return CompanyProfile(**fields)


ROAD = PastContract(firm_id=1, title="Bridge approach road", value=Decimal("28000000"), type="Road works", year=2023)


def statuses(result):
    return {reason.rule: reason.status for reason in result.reasons}


def test_every_rule_met_scores_100():
    result = fit_score(notice(), profile(), [ROAD], NOW)
    assert result.score == 100
    assert statuses(result) == {"turnover": MET, "experience": MET, "similar_contracts": MET, "deadline": MET}


# --- turnover ---------------------------------------------------------------


def test_turnover_below_the_requirement_is_not_met():
    result = fit_score(notice(), profile(annual_turnover=Decimal("10000000")), [ROAD], NOW)
    assert statuses(result)["turnover"] == NOT_MET
    assert result.reasons[0].message == "Turnover Tk 1 crore against Tk 3 crore required."
    assert result.score == 75


def test_turnover_exactly_at_the_requirement_is_met():
    result = fit_score(notice(), profile(annual_turnover=Decimal("30000000")), [ROAD], NOW)
    assert statuses(result)["turnover"] == MET


def test_turnover_is_unknown_when_the_notice_does_not_say():
    result = fit_score(notice(required_turnover=None), profile(), [ROAD], NOW)
    assert statuses(result)["turnover"] == UNKNOWN
    assert result.score == 75  # unknown never counts as a pass


def test_turnover_is_unknown_when_the_profile_is_empty():
    assert statuses(fit_score(notice(), profile(annual_turnover=None), [ROAD], NOW))["turnover"] == UNKNOWN
    assert statuses(fit_score(notice(), None, [ROAD], NOW))["turnover"] == UNKNOWN


# --- experience -------------------------------------------------------------


def test_experience_below_the_requirement_is_not_met():
    result = fit_score(notice(), profile(years_of_experience=3), [ROAD], NOW)
    assert statuses(result)["experience"] == NOT_MET
    assert "3 years of experience against 5 required" in result.reasons[1].message


def test_experience_is_unknown_when_either_side_is_missing():
    assert statuses(fit_score(notice(required_experience_years=None), profile(), [ROAD], NOW))["experience"] == UNKNOWN
    assert statuses(fit_score(notice(), profile(years_of_experience=None), [ROAD], NOW))["experience"] == UNKNOWN


def test_zero_years_is_a_real_answer_not_missing_data():
    result = fit_score(notice(required_experience_years=0), profile(years_of_experience=0), [ROAD], NOW)
    assert statuses(result)["experience"] == MET


# --- similar contracts ------------------------------------------------------


def test_a_contract_in_another_category_is_not_similar():
    supply = PastContract(firm_id=1, title="Computers", value=Decimal("1"), type="Supply of computers", year=2024)
    assert statuses(fit_score(notice(), profile(), [supply], NOW))["similar_contracts"] == NOT_MET
    assert statuses(fit_score(notice(category="goods"), profile(), [supply], NOW))["similar_contracts"] == MET


def test_no_contracts_recorded_is_unknown():
    assert statuses(fit_score(notice(), profile(), [], NOW))["similar_contracts"] == UNKNOWN


@pytest.mark.parametrize(
    ("contract_type", "category"),
    [
        ("Road works", "works"),
        (None, "works"),
        ("Supply of furniture", "goods"),
        ("Equipment hire", "goods"),
        ("Design and supervision consultancy", "services"),
        ("Security services", "services"),
    ],
)
def test_contract_category(contract_type, category):
    assert contract_category(contract_type) == category


# --- deadline ---------------------------------------------------------------


def test_a_passed_deadline_is_not_met():
    result = fit_score(notice(deadline=NOW - timedelta(minutes=1)), profile(), [ROAD], NOW)
    assert statuses(result)["deadline"] == NOT_MET
    assert result.score == 75


def test_a_deadline_without_a_zone_is_read_as_utc():
    # SQLite gives times back without a zone.
    naive = (NOW + timedelta(hours=1)).replace(tzinfo=None)
    assert statuses(fit_score(notice(deadline=naive), profile(), [ROAD], NOW))["deadline"] == MET


# --- the whole score --------------------------------------------------------


def test_an_empty_profile_scores_only_the_deadline():
    result = fit_score(notice(), None, [], NOW)
    assert result.score == 25
    assert [reason.status for reason in result.reasons] == [UNKNOWN, UNKNOWN, UNKNOWN, MET]


@pytest.mark.parametrize(
    ("amount", "words"),
    [("30000000", "Tk 3 crore"), ("42000000", "Tk 4.2 crore"), ("7500000", "Tk 75 lakh"), ("100000000", "Tk 10 crore"), ("5000", "Tk 5000")],
)
def test_amounts_are_written_in_lakh_and_crore(amount, words):
    assert lakh_crore(Decimal(amount)) == words
