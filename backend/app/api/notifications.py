"""The logged-in user's deadline reminder settings, and a test email."""

from pathlib import Path

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.api.deps import CurrentUser, DbSession
from app.core.config import settings
from app.notifications.mailer import MailError, delivery_mode, send_email
from app.notifications.reminders import compose, upcoming_for_firm

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


class ReminderSettingsOut(BaseModel):
    email: str
    email_reminders: bool
    # Days before a deadline when reminders go out, e.g. [1, 3, 7].
    reminder_days: list[int]
    # "smtp": real emails. "outbox": saved as files on the server (no mail server set up).
    delivery: str
    # False when REMINDERS_ENABLED is off for the whole server.
    server_enabled: bool


class ReminderSettingsIn(BaseModel):
    email_reminders: bool


class TestEmailOut(BaseModel):
    delivery: str
    detail: str
    tenders: int


def _settings_out(user) -> ReminderSettingsOut:
    return ReminderSettingsOut(
        email=user.email,
        email_reminders=user.email_reminders,
        reminder_days=settings.reminder_day_list,
        delivery=delivery_mode(),
        server_enabled=settings.reminders_enabled,
    )


@router.get("/settings", response_model=ReminderSettingsOut)
def get_settings(current_user: CurrentUser) -> ReminderSettingsOut:
    return _settings_out(current_user)


@router.put("/settings", response_model=ReminderSettingsOut)
def update_settings(payload: ReminderSettingsIn, current_user: CurrentUser, db: DbSession) -> ReminderSettingsOut:
    current_user.email_reminders = payload.email_reminders
    db.commit()
    return _settings_out(current_user)


@router.post("/test", response_model=TestEmailOut)
def send_test_email(current_user: CurrentUser, db: DbSession) -> TestEmailOut:
    """Sends the reminder email now, listing the firm's saved tenders that
    close soon, so the user can see what reminders look like."""
    if current_user.firm_id is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User does not belong to a firm")
    items = upcoming_for_firm(db, current_user.firm_id)
    if items:
        subject, text, html = compose(items)
        subject = "[Test] " + subject
    else:
        subject = "[Test] TenderSathi deadline reminders are working"
        text = (
            "This is a test email from TenderSathi.\n\n"
            "None of your saved tenders close within the next "
            f"{max(settings.reminder_day_list or [7])} days. When one does, you will get a reminder "
            f"{', '.join(str(d) for d in sorted(settings.reminder_day_list, reverse=True))} day(s) before its deadline."
        )
        html = None
    try:
        where = send_email(current_user.email, subject, text, html)
    except MailError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from None
    mode = delivery_mode()
    detail = (
        f"Sent to {current_user.email}."
        if mode == "smtp"
        else f"No mail server is set up, so the email was saved on the server as outbox/{Path(where).name}."
    )
    return TestEmailOut(delivery=mode, detail=detail, tenders=len(items))
