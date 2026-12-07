"""Deadline reminders for saved tenders.

    from app.notifications.reminders import send_due_reminders
    run = send_due_reminders(db)

A saved tender the firm is still working on (status "interested" or
"preparing") gets a reminder when its deadline is REMINDER_DAYS away
(default 7, 3 and 1 days). Each user of the firm who has reminders switched
on gets one email listing every tender that reached a new threshold, and
each (user, tender, threshold) is logged in reminder_logs so it is never
sent twice. A tender saved two days before its deadline gets the 3-day
reminder once, then the 1-day one; never a late 7-day one.

The scheduler (app/scheduler.py) calls send_due_reminders every
REMINDER_CHECK_MINUTES while the API runs.
"""

import logging
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from html import escape

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.discovery.fit import as_utc
from app.discovery.sources import BANGLADESH
from app.models import ReminderLog, SavedTender, TenderNotice, User
from app.notifications.mailer import MailError, send_email

log = logging.getLogger(__name__)

# Statuses that still need a bid to be prepared or sent.
ACTIVE_STATUSES = ("interested", "preparing")


@dataclass(frozen=True)
class DueItem:
    saved: SavedTender
    notice: TenderNotice
    days_before: int
    time_left: timedelta


@dataclass
class ReminderRun:
    emails_sent: int = 0
    tenders_reminded: int = 0
    failures: list[str] = field(default_factory=list)


def threshold_for(time_left: timedelta, days: list[int]) -> int | None:
    """The smallest reminder threshold the deadline is within, if any."""
    for d in sorted(days):
        if time_left <= timedelta(days=d):
            return d
    return None


def _active_saved(db: Session, now: datetime, horizon_days: int) -> list[tuple[SavedTender, TenderNotice]]:
    rows = db.execute(
        select(SavedTender, TenderNotice)
        .join(TenderNotice, SavedTender.notice_id == TenderNotice.id)
        .where(
            SavedTender.status.in_(ACTIVE_STATUSES),
            TenderNotice.deadline > now,
            TenderNotice.deadline <= now + timedelta(days=horizon_days),
        )
        .order_by(TenderNotice.deadline)
    ).all()
    return [(saved, notice) for saved, notice in rows]


def due_reminders(db: Session, now: datetime | None = None) -> dict[int, list[DueItem]]:
    """Reminders not yet sent, per user id."""
    now = now or datetime.now(timezone.utc)
    days = settings.reminder_day_list
    if not days:
        return {}
    by_firm: dict[int, list[DueItem]] = defaultdict(list)
    for saved, notice in _active_saved(db, now, max(days)):
        time_left = as_utc(notice.deadline) - now
        threshold = threshold_for(time_left, days)
        if threshold is not None:
            by_firm[saved.firm_id].append(DueItem(saved, notice, threshold, time_left))
    if not by_firm:
        return {}

    users = db.scalars(
        select(User).where(User.firm_id.in_(by_firm), User.email_reminders.is_(True))
    ).all()
    sent = {
        (row.user_id, row.saved_tender_id, row.days_before)
        for row in db.scalars(select(ReminderLog).where(ReminderLog.user_id.in_([u.id for u in users])))
    }
    due: dict[int, list[DueItem]] = {}
    for user in users:
        items = [
            item
            for item in by_firm[user.firm_id]
            if (user.id, item.saved.id, item.days_before) not in sent
        ]
        if items:
            due[user.id] = items
    return due


def _time_left_text(time_left: timedelta) -> str:
    hours = int(time_left.total_seconds() // 3600)
    if hours < 24:
        return f"{max(hours, 1)} hour{'s' if hours != 1 else ''} left"
    # Nearest whole day: 1 day 23 hours reads as "2 days left".
    days = max(1, round(time_left.total_seconds() / 86400))
    return f"{days} day{'s' if days != 1 else ''} left"


def _deadline_text(deadline: datetime) -> str:
    return as_utc(deadline).astimezone(BANGLADESH).strftime("%d %b %Y, %I:%M %p") + " (Bangladesh time)"


def compose(items: list[DueItem]) -> tuple[str, str, str]:
    """Subject, plain text and HTML for one user's reminder email."""
    count = len(items)
    soonest = min(items, key=lambda i: i.time_left)
    subject = (
        f"Deadline in {_time_left_text(soonest.time_left).replace(' left', '')}: {soonest.notice.title[:60]}"
        if count == 1
        else f"{count} saved tenders close soon"
    )
    link = settings.app_url.rstrip("/") + "/saved"

    text_lines = ["These saved tenders close soon:", ""]
    for item in items:
        n = item.notice
        text_lines += [
            f"- {n.title}",
            f"  {n.procuring_entity}",
            f"  Closes {_deadline_text(n.deadline)} - {_time_left_text(item.time_left)}",
            f"  Status: {item.saved.status.replace('_', ' ')}",
            "",
        ]
    text_lines += [
        f"Open your saved tenders: {link}",
        "",
        "You get this because deadline reminders are on. Turn them off on the Saved page in TenderSathi.",
    ]

    rows = "".join(
        f"""<tr><td style="padding:12px 0;border-bottom:1px solid #e5e7eb">
<div style="font-weight:600;color:#111827">{escape(item.notice.title)}</div>
<div style="color:#4b5563;font-size:13px">{escape(item.notice.procuring_entity)}</div>
<div style="font-size:13px;margin-top:4px"><span style="color:#b91c1c;font-weight:600">{escape(_time_left_text(item.time_left))}</span>
<span style="color:#6b7280"> &middot; closes {escape(_deadline_text(item.notice.deadline))}</span></div>
</td></tr>"""
        for item in items
    )
    html = f"""<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px">
<table role="presentation" style="max-width:560px;margin:auto;background:#ffffff;border-radius:8px;padding:24px" width="100%">
<tr><td><div style="font-size:18px;font-weight:700;color:#1d4ed8">TenderSathi</div>
<p style="color:#111827;font-size:15px">These saved tenders close soon:</p></td></tr>
{rows}
<tr><td style="padding-top:20px"><a href="{escape(link)}" style="background:#1d4ed8;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:6px;display:inline-block">Open saved tenders</a></td></tr>
<tr><td style="padding-top:20px;color:#6b7280;font-size:12px">You get this because deadline reminders are on. Turn them off on the Saved page in TenderSathi.</td></tr>
</table></body></html>"""
    return subject, "\n".join(text_lines), html


def send_due_reminders(db: Session, now: datetime | None = None) -> ReminderRun:
    run = ReminderRun()
    due = due_reminders(db, now)
    for user_id, items in due.items():
        user = db.get(User, user_id)
        if user is None:
            continue
        subject, text, html = compose(items)
        try:
            send_email(user.email, subject, text, html)
        except MailError as exc:
            log.warning("%s", exc)
            run.failures.append(str(exc))
            continue
        for item in items:
            db.add(ReminderLog(user_id=user.id, saved_tender_id=item.saved.id, days_before=item.days_before))
        db.commit()
        run.emails_sent += 1
        run.tenders_reminded += len(items)
    return run


def upcoming_for_firm(db: Session, firm_id: int, now: datetime | None = None) -> list[DueItem]:
    """The firm's active saved tenders closing within the largest threshold,
    whether or not a reminder was sent. Used for the test email."""
    now = now or datetime.now(timezone.utc)
    days = settings.reminder_day_list or [7]
    items = []
    for saved, notice in _active_saved(db, now, max(days)):
        if saved.firm_id == firm_id:
            time_left = as_utc(notice.deadline) - now
            items.append(DueItem(saved, notice, threshold_for(time_left, days) or max(days), time_left))
    return items
