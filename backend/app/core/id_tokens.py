"""Checks the ID tokens that Google and Apple give the browser at sign-in.

An ID token is a JWT signed by the provider. It is trusted only when:
- its signature matches one of the provider's published keys (JWKS),
- it was issued by that provider (iss) for this app (aud = our client ID),
- it has not expired,
- for Google, the email in it has been verified by Google.

The provider's keys are fetched over HTTPS and cached by PyJWKClient.
"""

from dataclasses import dataclass
from functools import lru_cache

import jwt

GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = ("accounts.google.com", "https://accounts.google.com")
APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys"
APPLE_ISSUER = "https://appleid.apple.com"


class InvalidIdToken(Exception):
    """The token is not a valid sign-in for this app."""


@dataclass(frozen=True)
class Identity:
    """Who signed in, as the provider vouches for it."""

    subject: str
    email: str | None
    email_verified: bool
    name: str | None


@lru_cache
def _jwks_client(url: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(url, cache_keys=True, lifespan=3600, timeout=10)


def _signing_key(token: str, jwks_url: str):
    try:
        return _jwks_client(jwks_url).get_signing_key_from_jwt(token).key
    except jwt.PyJWKClientConnectionError as exc:
        raise InvalidIdToken("The sign-in provider could not be reached. Try again.") from exc
    except jwt.PyJWKClientError as exc:
        raise InvalidIdToken("The sign-in token is not signed by the provider.") from exc
    except jwt.InvalidTokenError as exc:
        raise InvalidIdToken("The sign-in token is malformed.") from exc


def _as_bool(value: object) -> bool:
    # Apple sends "true"/"false" as strings, Google as booleans.
    return value is True or str(value).lower() == "true"


def verify_google(token: str, client_id: str, *, key=None) -> Identity:
    """`key` is for tests; normally the key comes from Google's JWKS."""
    try:
        claims = jwt.decode(
            token,
            key or _signing_key(token, GOOGLE_JWKS_URL),
            algorithms=["RS256"],
            audience=client_id,
            options={"require": ["iss", "aud", "exp", "sub"]},
            leeway=30,
        )
    except jwt.InvalidTokenError as exc:
        raise InvalidIdToken(f"The Google sign-in could not be verified ({exc}).") from exc
    if claims.get("iss") not in GOOGLE_ISSUERS:
        raise InvalidIdToken("The token was not issued by Google.")
    email = claims.get("email")
    verified = _as_bool(claims.get("email_verified"))
    if not email or not verified:
        raise InvalidIdToken("Your Google account has no verified email address.")
    return Identity(
        subject=str(claims["sub"]), email=email.lower(), email_verified=True, name=claims.get("name")
    )


def verify_apple(token: str, client_id: str, *, key=None) -> Identity:
    """Apple includes the email on every token, but the name only reaches the
    browser on the first sign-in, so it is not part of the token."""
    try:
        claims = jwt.decode(
            token,
            key or _signing_key(token, APPLE_JWKS_URL),
            algorithms=["RS256"],
            audience=client_id,
            issuer=APPLE_ISSUER,
            options={"require": ["iss", "aud", "exp", "sub"]},
            leeway=30,
        )
    except jwt.InvalidTokenError as exc:
        raise InvalidIdToken(f"The Apple sign-in could not be verified ({exc}).") from exc
    email = claims.get("email")
    return Identity(
        subject=str(claims["sub"]),
        email=email.lower() if email else None,
        email_verified=_as_bool(claims.get("email_verified")),
        name=None,
    )
