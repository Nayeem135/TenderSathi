"""The notices API: filters, sorting, paging and the fit score per firm."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.models import TenderNotice

NOW = datetime.now(timezone.utc)


def add_notice(db, ref, **overrides) -> TenderNotice:
    fields = dict(
        source="sample",
        source_ref=ref,
        title=f"Notice {ref}",
        procuring_entity="LGED, Sirajganj",
        category="works",
        location="Sirajganj",
        estimated_value=Decimal("45000000"),
        required_turnover=Decimal("30000000"),
        required_experience_years=5,
        published_at=NOW - timedelta(days=5),
        deadline=NOW + timedelta(days=10),
    )
    fields.update(overrides)
    notice = TenderNotice(**fields)
    db.add(notice)
    db.commit()
    return notice


@pytest.fixture
def headers(auth_headers):
    return auth_headers("owner@example.com", "Rahman Builders")


def refs(response) -> list[str]:
    assert response.status_code == 200, response.text
    return [item["source_ref"] for item in response.json()["items"]]


# --- GET /api/notices -----------------------------------------------------------


def test_notices_need_a_login(client):
    assert client.get("/api/notices").status_code == 401


def test_closed_notices_are_hidden_unless_asked_for(client, db_session, headers):
    add_notice(db_session, "OPEN")
    add_notice(db_session, "CLOSED", deadline=NOW - timedelta(hours=1))

    assert refs(client.get("/api/notices", headers=headers)) == ["OPEN"]
    assert set(refs(client.get("/api/notices?include_closed=true", headers=headers))) == {"OPEN", "CLOSED"}


def test_search_matches_title_or_entity_case_insensitively(client, db_session, headers):
    add_notice(db_session, "A", title="Construction of RCC bridge")
    add_notice(db_session, "B", title="Drainage works", procuring_entity="Bridges Division")
    add_notice(db_session, "C", title="Road works")

    assert set(refs(client.get("/api/notices?q=BRIDGE", headers=headers))) == {"A", "B"}
    # % and _ are searched for literally, not as wildcards.
    assert refs(client.get("/api/notices?q=%25", headers=headers)) == []


def test_filters_by_category_location_value_and_deadline(client, db_session, headers):
    add_notice(db_session, "WORKS-SIRAJ")
    add_notice(db_session, "GOODS", category="goods")
    add_notice(db_session, "PABNA", location="Pabna")
    add_notice(db_session, "SMALL", estimated_value=Decimal("5000000"))
    add_notice(db_session, "NO-VALUE", estimated_value=None)
    add_notice(db_session, "LATE", deadline=NOW + timedelta(days=40))

    get = lambda query: set(refs(client.get(f"/api/notices?{query}", headers=headers)))  # noqa: E731
    assert get("category=goods") == {"GOODS"}
    assert get("location=pabna") == {"PABNA"}
    assert get("max_value=10000000") == {"SMALL"}
    # A notice without a stated value is not inside any value range.
    assert "NO-VALUE" not in get("min_value=0")
    in_a_month = (NOW + timedelta(days=30)).date().isoformat()
    assert "LATE" not in get(f"deadline_to={in_a_month}")
    assert get(f"deadline_from={in_a_month}") == {"LATE"}


def test_invalid_filters_are_refused_with_field_messages(client, headers):
    for query, field in [
        ("category=boats", "category"),
        ("sort=random", "sort"),
        ("page_size=51", "page_size"),
        ("page=0", "page"),
        ("min_value=-5", "min_value"),
        ("min_value=10&max_value=5", "min_value"),
        ("deadline_from=2026-12-20&deadline_to=2026-12-01", "deadline_from"),
    ]:
        response = client.get(f"/api/notices?{query}", headers=headers)
        assert response.status_code == 422, query
        assert field in response.json()["errors"], query


def test_sorting_and_paging(client, db_session, headers):
    for days in (3, 1, 2):
        add_notice(db_session, f"D{days}", deadline=NOW + timedelta(days=days), published_at=NOW - timedelta(days=10 - days))

    assert refs(client.get("/api/notices", headers=headers)) == ["D1", "D2", "D3"]
    assert refs(client.get("/api/notices?sort=newest", headers=headers)) == ["D3", "D2", "D1"]

    page2 = client.get("/api/notices?page_size=2&page=2", headers=headers).json()
    assert [n["source_ref"] for n in page2["items"]] == ["D3"]
    assert (page2["total"], page2["page"], page2["page_size"]) == (3, 2, 2)


def test_each_item_carries_the_firms_fit_and_saved_state(client, db_session, headers):
    add_notice(db_session, "BIG", required_turnover=Decimal("500000000"))
    add_notice(db_session, "FITS")
    client.put(
        "/api/profile",
        headers=headers,
        json={"annual_turnover": "42000000", "years_of_experience": 8},
    )
    client.post(
        "/api/profile/contracts",
        headers=headers,
        json={"title": "Bridge approach road", "value": "28000000", "type": "Road works", "year": 2023},
    )

    items = {n["source_ref"]: n for n in client.get("/api/notices?sort=fit", headers=headers).json()["items"]}
    assert items["FITS"]["fit_score"] == 100
    assert items["BIG"]["fit_score"] == 75
    assert [r["rule"] for r in items["BIG"]["fit_reasons"]] == ["turnover", "experience", "similar_contracts", "deadline"]
    assert items["BIG"]["fit_reasons"][0]["status"] == "not_met"
    assert refs(client.get("/api/notices?sort=fit", headers=headers)) == ["FITS", "BIG"]
    assert items["FITS"]["is_saved"] is False and items["FITS"]["saved_tender_id"] is None
    # Money travels as text, so no precision is lost.
    assert items["FITS"]["estimated_value"] == "45000000.00"


def test_one_notice_with_its_breakdown(client, db_session, headers):
    notice = add_notice(db_session, "ONE", deadline=NOW - timedelta(days=1))
    body = client.get(f"/api/notices/{notice.id}", headers=headers).json()
    assert body["source_ref"] == "ONE"
    assert body["fit_reasons"][3] == {"rule": "deadline", "status": "not_met", "message": "The deadline has passed."}
    assert client.get("/api/notices/9999", headers=headers).status_code == 404
