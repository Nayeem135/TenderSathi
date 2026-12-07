"""Sign in with Google and Sign in with Apple.

The browser does the provider's sign-in (Google Identity Services, or Apple's
JS SDK) and sends us the ID token it got back. We check that token
(app/core/id_tokens.py) and answer with our own access token, exactly like
the password login does.

Which account it signs in to:
1. the user who signed in with this provider account before (matched on
   the provider's permanent "sub" id), else
2. the user with the same, provider-verified email, who is then linked to
   the provider so step 1 finds them next time, else
3. a new user and firm. Like registration, that needs a firm name: when it
   is missing the answer is 422 with a "firm_name" field error, and the
   browser asks for it and sends the same token again.

Each provider is switched off until its client ID is set in .env.
"""

import secrets
from typing import Literal

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.deps import DbSession
from app.api.errors import FieldErrors
from app.core import id_tokens
from app.core.config import settings
from app.core.security import create_access_token, hash_password
from app.models import CompanyProfile, Firm, User
from app.schemas.auth import TokenResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


class ProvidersOut(BaseModel):
    google_client_id: str | None
    apple_client_id: str | None
    apple_redirect_uri: str | None


class GoogleSignIn(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)
    firm_name: str | None = Field(default=None, max_length=255)


class AppleSignIn(BaseModel):
    id_token: str = Field(min_length=1, max_length=8192)
    firm_name: str | None = Field(default=None, max_length=255)


@router.get("/providers", response_model=ProvidersOut)
def providers() -> ProvidersOut:
    """Which social sign-in buttons the browser should switch on."""
    return ProvidersOut(
        google_client_id=settings.google_client_id or None,
        apple_client_id=settings.apple_client_id or None,
        apple_redirect_uri=(settings.apple_redirect_uri or settings.app_url) if settings.apple_client_id else None,
    )


def _not_configured(provider: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=f"{provider} sign-in is not set up on this server.",
    )


def _rejected(exc: id_tokens.InvalidIdToken) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=str(exc),
        headers={"WWW-Authenticate": "Bearer"},
    )


def _sign_in(
    db: DbSession,
    provider: Literal["google", "apple"],
    identity: id_tokens.Identity,
    firm_name: str | None,
) -> TokenResponse:
    sub_column = User.google_sub if provider == "google" else User.apple_sub
    sub_field = f"{provider}_sub"

    user = db.scalar(select(User).where(sub_column == identity.subject))
    if user is None and identity.email and identity.email_verified:
        user = db.scalar(select(User).where(User.email == identity.email))
        if user is not None:
            setattr(user, sub_field, identity.subject)
            db.commit()

    if user is None:
        if not identity.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The provider did not share an email address, so no account can be made.",
            )
        name = (firm_name or "").strip()
        if not name:
            raise FieldErrors(
                status_code=422,
                detail="Enter your firm's name to finish creating your account.",
                errors={"firm_name": "Firm name is required"},
            )
        firm = Firm(name=name)
        user = User(
            email=identity.email,
            # A password nobody knows: this account signs in with the provider.
            hashed_password=hash_password(secrets.token_urlsafe(32)),
            firm=firm,
            **{sub_field: identity.subject},
        )
        db.add(user)
        try:
            db.flush()
            db.add(CompanyProfile(firm_id=firm.id))
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This account was just created. Please try signing in again.",
            ) from None

    return TokenResponse(access_token=create_access_token(user.id))


@router.post("/google", response_model=TokenResponse)
def google_sign_in(payload: GoogleSignIn, db: DbSession) -> TokenResponse:
    if not settings.google_client_id:
        raise _not_configured("Google")
    try:
        identity = id_tokens.verify_google(payload.credential, settings.google_client_id)
    except id_tokens.InvalidIdToken as exc:
        raise _rejected(exc) from None
    return _sign_in(db, "google", identity, payload.firm_name)


@router.post("/apple", response_model=TokenResponse)
def apple_sign_in(payload: AppleSignIn, db: DbSession) -> TokenResponse:
    if not settings.apple_client_id:
        raise _not_configured("Apple")
    try:
        identity = id_tokens.verify_apple(payload.id_token, settings.apple_client_id)
    except id_tokens.InvalidIdToken as exc:
        raise _rejected(exc) from None
    return _sign_in(db, "apple", identity, payload.firm_name)
