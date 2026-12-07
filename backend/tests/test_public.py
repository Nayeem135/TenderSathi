"""The landing page's public summary: no login, open notices only, no firm data."""

from datetime import datetime, timedelta, timezone

from app.models import TenderNotice

NOW = datetime.now(timezone.utc)


def add(db, ref, source="egp", days=5, location="Dhaka", published_days_ago=1):
    db.add(TenderNotice(
        source=source, source_ref=ref, title=f"Notice {ref}", procuring_entity="LGED",
        category="works", location=location, deadline=NOW + timedelta(days=days),
        published_at=NOW - timedelta(days=published_days_ago),
    ))
    db.commit()


def test_summary_needs_no_login_and_counts_open_notices(client, db_session):
    add(db_session, "1", published_days_ago=3)
    add(db_session, "2", location="Sylhet", published_days_ago=1)
    add(db_session, "3", source="sample", location="Dhaka", published_days_ago=5)
    add(db_session, "old", days=-1)
    body = client.get("/api/public/summary").json()
    assert body["open_notices"] == 3
    assert body["live_egp_notices"] == 2
    assert body["districts"] == 2
    # Newest first, closed notices left out.
    assert [n["source_ref"] for n in body["latest"]] == ["2", "1", "3"]
    assert "fit_score" not in body["latest"][0]
