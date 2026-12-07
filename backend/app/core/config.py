from functools import lru_cache
from pathlib import Path

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Repo root .env (shared with docker-compose). Inside the container the file
# is absent and values come from real environment variables instead.
_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"

# The value shipped in .env.example. Fine for local dev, refused in production.
_PLACEHOLDER_JWT_SECRET = "dev-only-secret-change-me-before-deploying-0000"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=_ENV_FILE, extra="ignore")

    environment: str = "development"
    database_url: str = "postgresql+psycopg://capstone:capstone@localhost:5432/capstone"
    # Comma-separated origins, e.g. "http://localhost:5173,http://127.0.0.1:5173"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Required: there is deliberately no default, so the app won't start
    # without JWT_SECRET being set.
    jwt_secret: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=60, gt=0)

    # Uploaded tender PDFs. A relative upload_dir is resolved against backend/.
    upload_dir: str = "uploads"
    max_upload_size_mb: int = Field(default=20, gt=0)

    # Condition extraction. With no key, sample conditions are used instead.
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"

    # The address of the web app, used for links in emails.
    app_url: str = "http://localhost:5173"

    # ---- live notices from e-GP (app/discovery/egp.py) ----
    # Hours between automatic e-GP imports while the API runs. 0 = off; run
    # `python -m app.scripts.import_notices --egp` by hand instead.
    egp_sync_hours: float = Field(default=0, ge=0)
    # Pages of the public "All tenders" list read per import, and rows per page.
    egp_max_pages: int = Field(default=4, gt=0, le=50)
    egp_page_size: int = Field(default=50, gt=0, le=100)
    # Seconds to wait between two requests to e-GP, to keep the load light.
    egp_request_delay: float = Field(default=2.0, ge=0)

    # ---- sign in with Google / Apple (app/api/social_auth.py) ----
    # Empty = that button tells the user it is not set up.
    google_client_id: str = ""
    # The Services ID from the Apple developer account, and the return URL
    # registered for it (must be https in production).
    apple_client_id: str = ""
    apple_redirect_uri: str = ""

    # ---- deadline reminder emails (app/notifications/) ----
    reminders_enabled: bool = True
    # Days before the deadline at which a reminder goes out.
    reminder_days: str = "7,3,1"
    # Minutes between two reminder checks while the API runs.
    reminder_check_minutes: int = Field(default=60, gt=0)
    # Without SMTP_HOST, emails are written to backend/outbox/ as .eml files
    # instead of being sent, so reminders can be tried without a mail server.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from: str = "TenderSathi <no-reply@tendersathi.local>"
    smtp_starttls: bool = True
    smtp_ssl: bool = False
    outbox_dir: str = "outbox"

    # Whether the background jobs (e-GP import, reminders) run inside the API.
    scheduler_enabled: bool = True

    @property
    def reminder_day_list(self) -> list[int]:
        days = {int(d) for d in self.reminder_days.split(",") if d.strip().isdigit()}
        return sorted(d for d in days if d > 0)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @model_validator(mode="after")
    def _no_placeholder_secret_in_production(self) -> "Settings":
        if self.environment == "production" and self.jwt_secret == _PLACEHOLDER_JWT_SECRET:
            raise ValueError("JWT_SECRET must be changed from the example value in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
