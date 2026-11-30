from datetime import datetime, timezone
from decimal import Decimal

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import Firm, SavedTender, Tender, TenderNotice


def make_notice(**overrides):
    fields = dict(
        source="sample",
        source_ref="eGP-1042337",
        title="Upazila road works, package 3",
        procuring_entity="LGED, Sirajganj",
        category="works",
        location="Sirajganj",
        estimated_value=Decimal("45000000"),
        required_turnover=Decimal("30000000"),
        required_experience_years=5,
        published_at=datetime(2026, 11, 20, tzinfo=timezone.utc),
        deadline=datetime(2026, 12, 15, 12, 0, tzinfo=timezone.utc),
    )
    fields.update(overrides)
    return TenderNotice(**fields)


@pytest.fixture
def firm(db_session):
    firm = Firm(name="Acme Builders")
    db_session.add(firm)
    db_session.commit()
    return firm


@pytest.fixture
def notice(db_session):
    notice = make_notice()
    db_session.add(notice)
    db_session.commit()
    return notice


def test_notice_can_be_saved_and_read_back(db_session, notice):
    loaded = db_session.scalar(select(TenderNotice))
    assert loaded.source_ref == "eGP-1042337"
    assert loaded.category == "works"
    assert loaded.required_turnover == Decimal("30000000")
    assert loaded.created_at is not None
    # Facts the notice does not give stay empty.
    assert loaded.tender_security is None
    assert loaded.document_url is None


def test_a_reference_is_unique_within_its_source(db_session, notice):
    db_session.add(make_notice(title="Copy"))
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_the_same_reference_may_come_from_two_sources(db_session, notice):
    db_session.add(make_notice(source="csv"))
    db_session.commit()

    assert len(db_session.scalars(select(TenderNotice)).all()) == 2


def test_saved_tender_defaults_to_interested(db_session, firm, notice):
    db_session.add(SavedTender(firm_id=firm.id, notice_id=notice.id))
    db_session.commit()

    saved = db_session.scalar(select(SavedTender))
    assert saved.status == "interested"
    assert saved.note is None
    assert saved.tender_id is None
    assert saved.saved_at is not None and saved.updated_at is not None
    assert saved.notice.title == "Upazila road works, package 3"


def test_a_firm_cannot_save_the_same_notice_twice(db_session, firm, notice):
    db_session.add(SavedTender(firm_id=firm.id, notice_id=notice.id))
    db_session.commit()

    db_session.add(SavedTender(firm_id=firm.id, notice_id=notice.id, note="again"))
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_two_firms_can_save_the_same_notice(db_session, firm, notice):
    other = Firm(name="Other Builders")
    db_session.add(other)
    db_session.commit()

    db_session.add_all(
        [
            SavedTender(firm_id=firm.id, notice_id=notice.id),
            SavedTender(firm_id=other.id, notice_id=notice.id, status="preparing"),
        ]
    )
    db_session.commit()

    assert len(db_session.scalars(select(SavedTender)).all()) == 2


def test_a_saved_tender_can_point_at_an_analysed_tender(db_session, firm, notice):
    tender = Tender(firm_id=firm.id, title=notice.title, file_path="1/abc.pdf")
    db_session.add(tender)
    db_session.commit()

    db_session.add(SavedTender(firm_id=firm.id, notice_id=notice.id, tender_id=tender.id))
    db_session.commit()

    saved = db_session.scalar(select(SavedTender))
    assert saved.tender.title == "Upazila road works, package 3"
