from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, health, notices, saved_tenders, social_auth, tenders
from app.api.errors import register_error_handlers
from app.core.config import settings
from app.routers import profile

app = FastAPI(title="TenderSathi API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(social_auth.router)
app.include_router(tenders.router)
app.include_router(profile.router)
app.include_router(notices.router)
app.include_router(saved_tenders.router)
