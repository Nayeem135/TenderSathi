"""The notices and saved-tenders APIs: filters, sorting, paging, the fit
score per firm, save / duplicate / update / delete, and firm isolation."""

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


# --- /api/saved-tenders ---------------------------------------------------------


def test_save_list_update_and_delete(client, db_session, headers):
    notice = add_notice(db_session, "S1")

    created = client.post("/api/saved-tenders", headers=headers, json={"notice_id": notice.id, "note": "  Ask the bank  "})
    assert created.status_code == 201
    saved = created.json()
    assert saved["status"] == "interested"
    assert saved["note"] == "Ask the bank"
    assert saved["notice"]["is_saved"] is True and saved["notice"]["saved_tender_id"] == saved["id"]

    listed = client.get(f"/api/notices/{notice.id}", headers=headers).json()
    assert listed["is_saved"] is True

    patched = client.patch(f"/api/saved-tenders/{saved['id']}", headers=headers, json={"status": "preparing"})
    assert patched.json()["status"] == "preparing"
    assert patched.json()["note"] == "Ask the bank"  # untouched: it was not sent

    cleared = client.patch(f"/api/saved-tenders/{saved['id']}", headers=headers, json={"note": None})
    assert cleared.json()["note"] is None

    assert client.delete(f"/api/saved-tenders/{saved['id']}", headers=headers).status_code == 204
    assert client.get("/api/saved-tenders", headers=headers).json() == []
    # The notice itself stays.
    assert client.get(f"/api/notices/{notice.id}", headers=headers).status_code == 200


def test_saving_the_same_notice_twice_is_a_conflict(client, db_session, headers):
    notice = add_notice(db_session, "S1")
    assert client.post("/api/saved-tenders", headers=headers, json={"notice_id": notice.id}).status_code == 201
    again = client.post("/api/saved-tenders", headers=headers, json={"notice_id": notice.id})
    assert again.status_code == 409
    assert again.json()["detail"] == "You have already saved this tender."


def test_saving_a_missing_notice_is_404(client, headers):
    assert client.post("/api/saved-tenders", headers=headers, json={"notice_id": 9999}).status_code == 404


def test_status_and_note_are_validated(client, db_session, headers):
    notice = add_notice(db_session, "S1")
    saved_id = client.post("/api/saved-tenders", headers=headers, json={"notice_id": notice.id}).json()["id"]

    for body, field in [
        ({"status": "won"}, "status"),
        ({"status": None}, "status"),
        ({"note": "x" * 1001}, "note"),
    ]:
        response = client.patch(f"/api/saved-tenders/{saved_id}", headers=headers, json=body)
        assert response.status_code == 422, body
        assert field in response.json()["errors"]

    too_long = client.post("/api/saved-tenders", headers=headers, json={"notice_id": notice.id, "note": "x" * 1001})
    assert too_long.status_code == 422
    assert client.patch(f"/api/saved-tenders/{saved_id}", headers=headers, json={"note": "x" * 1000}).status_code == 200


def test_saved_list_filters_by_status_and_sorts(client, db_session, headers):
    late = add_notice(db_session, "LATE", deadline=NOW + timedelta(days=20))
    soon = add_notice(db_session, "SOON", deadline=NOW + timedelta(days=2))
    first = client.post("/api/saved-tenders", headers=headers, json={"notice_id": late.id}).json()
    client.post("/api/saved-tenders", headers=headers, json={"notice_id": soon.id})
    client.patch(f"/api/saved-tenders/{first['id']}", headers=headers, json={"status": "submitted"})

    by_deadline = client.get("/api/saved-tenders", headers=headers).json()
    assert [s["notice"]["source_ref"] for s in by_deadline] == ["SOON", "LATE"]
    submitted = client.get("/api/saved-tenders?status=submitted", headers=headers).json()
    assert [s["notice"]["source_ref"] for s in submitted] == ["LATE"]
    assert client.get("/api/saved-tenders?status=won", headers=headers).status_code == 422
    assert client.get("/api/saved-tenders?sort=saved_at", headers=headers).status_code == 200


def test_firms_cannot_see_or_touch_each_others_saved_tenders(client, db_session, auth_headers):
    notice = add_notice(db_session, "S1")
    first = auth_headers("first@example.com", "First Builders")
    second = auth_headers("second@example.com", "Second Builders")
    saved_id = client.post("/api/saved-tenders", headers=first, json={"notice_id": notice.id}).json()["id"]

    assert client.get("/api/saved-tenders", headers=second).json() == []
    assert client.get(f"/api/notices/{notice.id}", headers=second).json()["is_saved"] is False
    # Another firm's saved tender looks exactly like one that does not exist.
    for response in (
        client.patch(f"/api/saved-tenders/{saved_id}", headers=second, json={"note": "mine now"}),
        client.delete(f"/api/saved-tenders/{saved_id}", headers=second),
    ):
        assert response.status_code == 404
        assert response.json()["detail"] == "Saved tender not found"
    # The second firm can still save the same notice for itself.
    assert client.post("/api/saved-tenders", headers=second, json={"notice_id": notice.id}).status_code == 201
    assert client.get("/api/saved-tenders", headers=first).json()[0]["note"] is None
