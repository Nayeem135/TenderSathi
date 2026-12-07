"""Deadline reminder emails: who gets one, when, and never twice."""

from datetime import datetime, timedelta, timezone
from email import message_from_bytes, policy

import pytest

from app.core.config import settings
from app.models import ReminderLog, SavedTender, TenderNotice, User
from app.notifications import reminders
from app.notifications.reminders import send_due_reminders, threshold_for

NOW = datetime(2026, 12, 7, 6, 0, tzinfo=timezone.utc)


@pytest.fixture(autouse=True)
def outbox(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "smtp_host", "")
    monkeypatch.setattr(settings, "outbox_dir", str(tmp_path))
    monkeypatch.setattr(settings, "reminder_days", "7,3,1")
    return tmp_path


def emails(folder):
    return [message_from_bytes(p.read_bytes(), policy=policy.default) for p in sorted(folder.glob("*.eml"))]


def setup_firm(client, db_session, auth_headers, email="owner@example.com"):
    headers = auth_headers(email, "Rahman Builders")
    user = db_session.query(User).filter_by(email=email).one()
    return headers, user


def save(db_session, firm_id, ref, deadline, status="interested"):
    notice = TenderNotice(
        source="sample", source_ref=ref, title=f"Road works {ref}", procuring_entity="LGED, Sirajganj",
        category="works", deadline=deadline,
    )
    db_session.add(notice)
    db_session.flush()
    saved = SavedTender(firm_id=firm_id, notice_id=notice.id, status=status)
    db_session.add(saved)
    db_session.commit()
    return saved


def test_threshold_is_the_smallest_one_reached():
    days = [1, 3, 7]
    assert threshold_for(timedelta(days=10), days) is None
    assert threshold_for(timedelta(days=6), days) == 7
    assert threshold_for(timedelta(days=2), days) == 3
    assert threshold_for(timedelta(hours=5), days) == 1


def test_one_email_per_user_listing_due_tenders_and_never_twice(client, db_session, auth_headers, outbox):
    _, user = setup_firm(client, db_session, auth_headers)
    save(db_session, user.firm_id, "A", NOW + timedelta(days=2))
    save(db_session, user.firm_id, "B", NOW + timedelta(days=6))
    save(db_session, user.firm_id, "far", NOW + timedelta(days=20))
    save(db_session, user.firm_id, "done", NOW + timedelta(days=2), status="submitted")
    save(db_session, user.firm_id, "closed", NOW - timedelta(days=1))

    run = send_due_reminders(db_session, NOW)
    assert (run.emails_sent, run.tenders_reminded) == (1, 2)
    [message] = emails(outbox)
    assert message["To"] == "owner@example.com"
    assert message["Subject"] == "2 saved tenders close soon"
    body = message.get_body(("plain",)).get_content()
    assert "Road works A" in body and "Road works B" in body and "Road works far" not in body

    # Run again: nothing new.
    assert send_due_reminders(db_session, NOW).emails_sent == 0
    # A day later tender A is within 1 day: a new reminder, only for A.
    later = send_due_reminders(db_session, NOW + timedelta(days=1, hours=2))
    assert later.tenders_reminded == 1
    assert db_session.query(ReminderLog).count() == 3


def test_users_who_turned_reminders_off_get_none(client, db_session, auth_headers, outbox):
    headers, user = setup_firm(client, db_session, auth_headers)
    save(db_session, user.firm_id, "A", NOW + timedelta(days=2))
    response = client.put("/api/notifications/settings", headers=headers, json={"email_reminders": False})
    assert response.json()["email_reminders"] is False
    assert send_due_reminders(db_session, NOW).emails_sent == 0


def test_settings_and_test_email(client, db_session, auth_headers, outbox):
    headers, user = setup_firm(client, db_session, auth_headers)
    body = client.get("/api/notifications/settings", headers=headers).json()
    assert body["email_reminders"] is True
    assert body["reminder_days"] == [1, 3, 7]
    assert body["delivery"] == "outbox"

    save(db_session, user.firm_id, "A", datetime.now(timezone.utc) + timedelta(days=2))
    response = client.post("/api/notifications/test", headers=headers)
    assert response.status_code == 200
    assert response.json()["tenders"] == 1
    [message] = emails(outbox)
    assert message["Subject"].startswith("[Test] Deadline in 2 days")


def test_a_failed_send_is_retried_next_time(client, db_session, auth_headers, monkeypatch):
    _, user = setup_firm(client, db_session, auth_headers)
    save(db_session, user.firm_id, "A", NOW + timedelta(days=2))

    def broken(*args, **kwargs):
        raise reminders.MailError("server down")

    monkeypatch.setattr(reminders, "send_email", broken)
    run = send_due_reminders(db_session, NOW)
    assert run.failures == ["server down"] and db_session.query(ReminderLog).count() == 0
    monkeypatch.undo()
    monkeypatch.setattr(settings, "smtp_host", "")
