import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, health, notices, notifications, public, saved_tenders, social_auth, tenders
from app.api.errors import register_error_handlers
from app.core.config import settings
from app.routers import profile
from app.scheduler import build_scheduler

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Background jobs (deadline reminders, e-GP import); see app/scheduler.py.
    scheduler = build_scheduler() if settings.scheduler_enabled else None
    if scheduler:
        scheduler.start()
    try:
        yield
    finally:
        if scheduler:
            scheduler.stop()


app = FastAPI(title="TenderSathi API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)

app.include_router(health.router)
app.include_router(public.router)
app.include_router(auth.router)
app.include_router(social_auth.router)
app.include_router(tenders.router)
app.include_router(profile.router)
app.include_router(notices.router)
app.include_router(saved_tenders.router)
app.include_router(notifications.router)
