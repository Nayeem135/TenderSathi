"""Background jobs that run inside the API process.

- Deadline reminders, every REMINDER_CHECK_MINUTES (if REMINDERS_ENABLED).
- An e-GP import, every EGP_SYNC_HOURS (if more than 0).

A single daemon thread wakes once a minute and runs whatever is due. Each
job opens its own database session, and an error in one job is logged and
does not stop the others. Set SCHEDULER_ENABLED=false to switch it off,
for example when running several API processes (then run the jobs from
cron with the import script instead).
"""

import logging
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass

from app.core.config import settings
from app.db.session import SessionLocal

log = logging.getLogger("app.scheduler")


def run_reminders() -> None:
    from app.notifications.reminders import send_due_reminders

    with SessionLocal() as db:
        run = send_due_reminders(db)
    if run.emails_sent or run.failures:
        log.info(
            "Reminders: %d email(s) for %d tender(s), %d failure(s)",
            run.emails_sent,
            run.tenders_reminded,
            len(run.failures),
        )


def run_egp_import() -> None:
    from app.discovery.egp import EgpSource
    from app.discovery.importer import import_notices

    source = EgpSource(
        max_pages=settings.egp_max_pages,
        page_size=settings.egp_page_size,
        delay=settings.egp_request_delay,
    )
    notices = source.fetch()
    with SessionLocal() as db:
        result = import_notices(db, notices)
    log.info("e-GP import: %d notices (%s), %d row(s) skipped", len(notices), result, len(source.skipped))


@dataclass
class Job:
    name: str
    every_seconds: float
    run: Callable[[], None]
    next_at: float = 0.0


class Scheduler:
    def __init__(self, jobs: list[Job], tick_seconds: float = 60):
        self.jobs = jobs
        self.tick_seconds = tick_seconds
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        if not self.jobs or self._thread:
            return
        now = time.monotonic()
        for job in self.jobs:
            # First run shortly after start-up, not all at the same moment.
            job.next_at = now + 15
        self._thread = threading.Thread(target=self._loop, name="tendersathi-scheduler", daemon=True)
        self._thread.start()
        log.info("Scheduler started: %s", ", ".join(job.name for job in self.jobs))

    def stop(self) -> None:
        self._stop.set()
        if self._thread:
            self._thread.join(timeout=5)
            self._thread = None

    def _loop(self) -> None:
        while not self._stop.is_set():
            now = time.monotonic()
            for job in self.jobs:
                if now >= job.next_at:
                    job.next_at = now + job.every_seconds
                    try:
                        job.run()
                    except Exception:
                        log.exception("Scheduled job %s failed", job.name)
            self._stop.wait(self.tick_seconds)


def build_scheduler() -> Scheduler:
    jobs: list[Job] = []
    if settings.reminders_enabled:
        jobs.append(Job("deadline reminders", settings.reminder_check_minutes * 60, run_reminders))
    if settings.egp_sync_hours > 0:
        jobs.append(Job("e-GP import", settings.egp_sync_hours * 3600, run_egp_import))
    return Scheduler(jobs)
