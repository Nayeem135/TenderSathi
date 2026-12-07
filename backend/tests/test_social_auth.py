"""Sign in with Google and Apple: token checks and which account is used."""

import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from app.api import social_auth
from app.core import id_tokens
from app.core.config import settings
from app.models import User

KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
OTHER_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
GOOGLE_ID = "123-test.apps.googleusercontent.com"
APPLE_ID = "com.example.tendersathi.web"


def make_token(key=KEY, **claims):
    now = int(time.time())
    payload = {"iat": now, "exp": now + 600, **claims}
    return jwt.encode(payload, key, algorithm="RS256")


def google_token(**overrides):
    claims = dict(iss="https://accounts.google.com", aud=GOOGLE_ID, sub="g-1",
                  email="Owner@Example.com", email_verified=True, name="Owner")
    claims.update(overrides)
    return make_token(**claims)


def apple_token(**overrides):
    claims = dict(iss="https://appleid.apple.com", aud=APPLE_ID, sub="a-1",
                  email="owner@example.com", email_verified="true")
    claims.update(overrides)
    return make_token(**claims)


# ---- the token checks ---------------------------------------------------------


def test_a_valid_google_token_gives_the_identity():
    identity = id_tokens.verify_google(google_token(), GOOGLE_ID, key=KEY.public_key())
    assert (identity.subject, identity.email, identity.email_verified) == ("g-1", "owner@example.com", True)


@pytest.mark.parametrize(
    "token",
    [
        make_token(OTHER_KEY, iss="accounts.google.com", aud=GOOGLE_ID, sub="g", email="a@b.c", email_verified=True),
        google_token(aud="someone-elses-app"),
        google_token(iss="https://evil.example"),
        google_token(exp=int(time.time()) - 3600),
        google_token(email_verified=False),
    ],
    ids=["wrong key", "wrong audience", "wrong issuer", "expired", "unverified email"],
)
def test_bad_google_tokens_are_refused(token):
    with pytest.raises(id_tokens.InvalidIdToken):
        id_tokens.verify_google(token, GOOGLE_ID, key=KEY.public_key())


def test_apple_token_checks_issuer_and_audience():
    assert id_tokens.verify_apple(apple_token(), APPLE_ID, key=KEY.public_key()).subject == "a-1"
    with pytest.raises(id_tokens.InvalidIdToken):
        id_tokens.verify_apple(apple_token(iss="https://accounts.google.com"), APPLE_ID, key=KEY.public_key())


# ---- the routes ------------------------------------------------------------------


@pytest.fixture
def providers_on(monkeypatch):
    monkeypatch.setattr(settings, "google_client_id", GOOGLE_ID)
    monkeypatch.setattr(settings, "apple_client_id", APPLE_ID)
    real_google, real_apple = id_tokens.verify_google, id_tokens.verify_apple
    monkeypatch.setattr(
        social_auth.id_tokens, "verify_google", lambda t, c: real_google(t, c, key=KEY.public_key())
    )
    monkeypatch.setattr(
        social_auth.id_tokens, "verify_apple", lambda t, c: real_apple(t, c, key=KEY.public_key())
    )


def me(client, token):
    return client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).json()


def test_providers_are_off_until_configured(client):
    assert client.get("/api/auth/providers").json() == {
        "google_client_id": None, "apple_client_id": None, "apple_redirect_uri": None,
    }
    response = client.post("/api/auth/google", json={"credential": google_token()})
    assert response.status_code == 503


def test_providers_lists_the_client_ids(client, providers_on):
    body = client.get("/api/auth/providers").json()
    assert body["google_client_id"] == GOOGLE_ID and body["apple_client_id"] == APPLE_ID


def test_a_new_google_user_is_asked_for_a_firm_name_then_created(client, db_session, providers_on):
    response = client.post("/api/auth/google", json={"credential": google_token()})
    assert response.status_code == 422
    assert "firm_name" in response.json()["errors"]

    response = client.post("/api/auth/google", json={"credential": google_token(), "firm_name": " Rahman Builders "})
    assert response.status_code == 200, response.text
    user = me(client, response.json()["access_token"])
    assert user["email"] == "owner@example.com"
    assert user["firm"]["name"] == "Rahman Builders"
    # The profile exists, as after a normal registration.
    profile = client.get("/api/profile", headers={"Authorization": f"Bearer {response.json()['access_token']}"})
    assert profile.status_code == 200

    # Next time no firm name is needed: the Google account is linked.
    again = client.post("/api/auth/google", json={"credential": google_token(email="changed@example.com")})
    assert again.status_code == 200
    assert me(client, again.json()["access_token"])["id"] == user["id"]


def test_google_links_to_an_existing_password_account_with_the_same_email(client, db_session, auth_headers, providers_on):
    auth_headers("owner@example.com", "Acme LLP")
    response = client.post("/api/auth/google", json={"credential": google_token()})
    assert response.status_code == 200
    user = db_session.query(User).filter_by(email="owner@example.com").one()
    assert user.google_sub == "g-1"
    assert me(client, response.json()["access_token"])["firm"]["name"] == "Acme LLP"


def test_apple_without_an_email_later_still_finds_the_user(client, providers_on):
    first = client.post("/api/auth/apple", json={"id_token": apple_token(), "firm_name": "Acme"})
    assert first.status_code == 200
    later = client.post("/api/auth/apple", json={"id_token": apple_token(email=None)})
    assert later.status_code == 200
    assert me(client, later.json()["access_token"])["email"] == "owner@example.com"


def test_an_invalid_token_is_401(client, providers_on):
    response = client.post("/api/auth/google", json={"credential": google_token(aud="other")})
    assert response.status_code == 401
