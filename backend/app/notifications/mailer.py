"""Sends one email.

With BREVO_API_KEY set the email goes out through Brevo's web API, which
works on hosts that block SMTP (such as Render's free plan). Otherwise, with
SMTP_HOST set in .env the email goes out through that server (for example
smtp.gmail.com with an app password, or any provider's SMTP relay).
Without either, the email is saved as a .eml file in backend/outbox/, which
any mail program can open, so reminders can be tried without a mail server.
"""

import logging
import smtplib
import ssl
from datetime import datetime, timezone
from email.message import EmailMessage
from email.utils import make_msgid, parseaddr
from pathlib import Path

import httpx

from app.core.config import settings

BREVO_URL = "https://api.brevo.com/v3/smtp/email"

log = logging.getLogger(__name__)

BACKEND_DIR = Path(__file__).resolve().parents[2]


class MailError(Exception):
    """The email could not be sent."""


def delivery_mode() -> str:
    """"smtp" when real emails go out (through SMTP or Brevo), else "outbox"."""
    return "smtp" if settings.brevo_api_key or settings.smtp_host else "outbox"


def _send_with_brevo(to: str, subject: str, text: str, html: str | None) -> str:
    name, address = parseaddr(settings.smtp_from)
    payload: dict = {
        "sender": {"email": address, **({"name": name} if name else {})},
        "to": [{"email": to}],
        "subject": subject,
        "textContent": text,
    }
    if html:
        payload["htmlContent"] = html
    try:
        response = httpx.post(
            BREVO_URL,
            json=payload,
            headers={"api-key": settings.brevo_api_key, "accept": "application/json"},
            timeout=30,
        )
    except httpx.HTTPError as exc:
        raise MailError(f"Could not send email to {to}: {exc}") from exc
    if response.status_code >= 300:
        raise MailError(f"Could not send email to {to}: Brevo answered {response.status_code} {response.text[:200]}")
    log.info("Email sent to %s through Brevo: %s", to, subject)
    return f"sent to {to}"


def outbox_dir() -> Path:
    path = Path(settings.outbox_dir)
    return path if path.is_absolute() else BACKEND_DIR / path


def build_message(to: str, subject: str, text: str, html: str | None = None) -> EmailMessage:
    message = EmailMessage()
    message["From"] = settings.smtp_from
    message["To"] = to
    message["Subject"] = subject
    message["Message-ID"] = make_msgid(domain="tendersathi.local")
    message.set_content(text)
    if html:
        message.add_alternative(html, subtype="html")
    return message


def send_email(to: str, subject: str, text: str, html: str | None = None) -> str:
    """Send it, or save it to the outbox. Returns where it went. Raises MailError."""
    if settings.brevo_api_key:
        return _send_with_brevo(to, subject, text, html)
    message = build_message(to, subject, text, html)
    if not settings.smtp_host:
        folder = outbox_dir()
        folder.mkdir(parents=True, exist_ok=True)
        stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S-%f")
        safe_to = "".join(c if c.isalnum() else "_" for c in to)[:60]
        path = folder / f"{stamp}-{safe_to}.eml"
        path.write_bytes(bytes(message))
        log.info("Email to %s saved to %s (no SMTP_HOST set)", to, path)
        return str(path)
    try:
        if settings.smtp_ssl:
            server: smtplib.SMTP = smtplib.SMTP_SSL(
                settings.smtp_host, settings.smtp_port, context=ssl.create_default_context(), timeout=30
            )
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30)
        with server:
            if settings.smtp_starttls and not settings.smtp_ssl:
                server.starttls(context=ssl.create_default_context())
            if settings.smtp_username:
                server.login(settings.smtp_username, settings.smtp_password)
            server.send_message(message)
    except (smtplib.SMTPException, OSError) as exc:
        raise MailError(f"Could not send email to {to}: {exc}") from exc
    log.info("Email sent to %s: %s", to, subject)
    return f"sent to {to}"
