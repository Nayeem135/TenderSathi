"""What the online deployment (render.yaml, DEPLOY.md) relies on."""

import io

import httpx
import pytest
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, settings
from app.models.stored_file import StoredFile
from app.models.tender import Tender
from app.notifications import mailer
from app.services import tender_storage

PDF_BYTES = b"%PDF-1.4\n% a tiny test pdf\n%%EOF\n"


# --- the database address ------------------------------------------------------


@pytest.mark.parametrize(
    ("given", "used"),
    [
        ("postgres://u:p@host/db", "postgresql+psycopg://u:p@host/db"),
        (
            "postgresql://u:p@ep-x.neon.tech/db?sslmode=require",
            "postgresql+psycopg://u:p@ep-x.neon.tech/db?sslmode=require",
        ),
        ("postgresql+psycopg://u:p@host/db", "postgresql+psycopg://u:p@host/db"),
        ("sqlite://", "sqlite://"),
    ],
)
def test_database_address_uses_the_installed_driver(given, used):
    assert Settings(database_url=given, jwt_secret="x" * 32).database_url == used


def test_migrations_use_the_direct_address_when_given():
    pooled = "postgresql://u:p@ep-x-pooler.neon.tech/db"
    direct = "postgresql://u:p@ep-x.neon.tech/db"
    both = Settings(database_url=pooled, database_url_unpooled=direct, jwt_secret="x" * 32)
    assert both.migration_database_url == "postgresql+psycopg://u:p@ep-x.neon.tech/db"
    only_pooled = Settings(database_url=pooled, database_url_unpooled="", jwt_secret="x" * 32)
    assert only_pooled.migration_database_url == "postgresql+psycopg://u:p@ep-x-pooler.neon.tech/db"


# --- PDFs kept in the database ---------------------------------------------------


@pytest.fixture
def db_copies(db_session, tmp_path, monkeypatch):
    """STORE_FILES_IN_DB on, with the copies in the test database."""
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    monkeypatch.setattr(settings, "store_files_in_db", True)
    factory = sessionmaker(bind=db_session.get_bind(), expire_on_commit=False)
    monkeypatch.setattr(tender_storage, "session_factory", factory)
    return db_session


def test_pdf_is_copied_into_the_database(db_copies):
    path = tender_storage.save_tender_pdf(io.BytesIO(PDF_BYTES), firm_id=1)
    assert db_copies.get(StoredFile, path).content == PDF_BYTES


def test_pdf_wiped_from_disk_comes_back_from_the_database(db_copies):
    path = tender_storage.save_tender_pdf(io.BytesIO(PDF_BYTES), firm_id=1)
    on_disk = tender_storage.upload_root() / path
    on_disk.unlink()  # what a restart on Render's free plan does

    assert tender_storage.resolve(path).read_bytes() == PDF_BYTES


def test_deleting_removes_the_database_copy_too(db_copies):
    path = tender_storage.save_tender_pdf(io.BytesIO(PDF_BYTES), firm_id=1)
    tender_storage.delete(path)

    db_copies.expire_all()
    assert db_copies.get(StoredFile, path) is None
    assert not (tender_storage.upload_root() / path).exists()


def test_without_the_setting_nothing_goes_into_the_database(db_session, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))
    path = tender_storage.save_tender_pdf(io.BytesIO(PDF_BYTES), firm_id=1)
    assert db_session.get(StoredFile, path) is None


def test_uploaded_tender_survives_a_wiped_disk(client, auth_headers, db_copies):
    headers = auth_headers()
    response = client.post(
        "/api/tenders",
        headers=headers,
        files={"file": ("bridge.pdf", PDF_BYTES, "application/pdf")},
    )
    assert response.status_code == 201, response.text
    path = db_copies.scalars(select(StoredFile.path)).one()
    assert path == db_copies.get(Tender, response.json()["id"]).file_path
    (tender_storage.upload_root() / path).unlink()

    assert tender_storage.resolve(path).read_bytes() == PDF_BYTES


# --- emails through Brevo ----------------------------------------------------------


def test_brevo_sends_through_its_web_api(monkeypatch):
    monkeypatch.setattr(settings, "brevo_api_key", "test-key")
    monkeypatch.setattr(settings, "smtp_from", "TenderSathi <alerts@example.com>")
    calls = []

    def fake_post(url, json, headers, timeout):
        calls.append((url, json, headers))
        return httpx.Response(201, json={"messageId": "<1@brevo>"})

    monkeypatch.setattr(mailer.httpx, "post", fake_post)

    result = mailer.send_email("owner@example.com", "Closes in 3 days", "text", "<p>html</p>")

    assert result == "sent to owner@example.com"
    assert mailer.delivery_mode() == "smtp"
    (url, payload, headers), = calls
    assert url == mailer.BREVO_URL
    assert headers["api-key"] == "test-key"
    assert payload["sender"] == {"email": "alerts@example.com", "name": "TenderSathi"}
    assert payload["to"] == [{"email": "owner@example.com"}]
    assert payload["htmlContent"] == "<p>html</p>"


def test_brevo_refusal_is_a_mail_error(monkeypatch):
    monkeypatch.setattr(settings, "brevo_api_key", "bad-key")
    monkeypatch.setattr(
        mailer.httpx, "post", lambda *a, **k: httpx.Response(401, json={"message": "Key not found"})
    )
    with pytest.raises(mailer.MailError, match="401"):
        mailer.send_email("owner@example.com", "Subject", "text")
