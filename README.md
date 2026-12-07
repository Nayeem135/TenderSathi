# TenderSathi

Final year capstone project.

- `backend/` — FastAPI + SQLAlchemy + Alembic (PostgreSQL)
- `frontend/` — Vite app (dev server on http://localhost:5173)

## Run with Docker

```
cp .env.example .env
docker compose up --build
```

- API: http://localhost:8000 (`/health`, interactive docs at `/docs`)
- PostgreSQL: `localhost:5432`
- Migrations run automatically when the `api` container starts.

## Run the backend without Docker

Needs a PostgreSQL reachable at the `DATABASE_URL` in `.env`.

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows; use `source .venv/bin/activate` on macOS/Linux
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

## Run the frontend

Docker only runs the API and the database; the frontend runs on your machine. It needs
Node.js 20 or newer and the API running on http://localhost:8000.

```
cd frontend
npm install
cp .env.example .env
npm run dev
```

Then open http://localhost:5173 and register a firm. See
[frontend/README.md](frontend/README.md) for more, including a mock mode that works
without the backend.

## Run the tests

Neither needs Docker or PostgreSQL: the backend tests use a temporary SQLite database,
and run with no Gemini key and no network.

```
cd backend
pytest              # with the virtual environment active

cd frontend
npm test
```

How the backend is designed (password hashing, JWT, how the tables relate) is
explained in [backend/README.md](backend/README.md).

## Backend layout

```
backend/
├── alembic/            migrations (versions/)
├── app/
│   ├── main.py         FastAPI app, CORS, router registration
│   ├── ai/             tender analysis pipeline (PDF reading, condition extraction, eligibility matching)
│   ├── api/            route modules
│   ├── core/config.py  settings loaded from .env
│   ├── db/             Base, engine, get_db session dependency
│   ├── models/         SQLAlchemy models
│   ├── schemas/        Pydantic request/response models
│   └── services/       business logic
└── tests/
```

## Auth

| Endpoint | Body | Success |
| --- | --- | --- |
| `POST /api/auth/register` | `{email, password, firm_name}` | `201` user (with `firm`) |
| `POST /api/auth/login` | `{email, password}` | `200` `{access_token, token_type}` |
| `GET /api/auth/me` | — | `200` current user |

Send the token as `Authorization: Bearer <access_token>`.

Errors with per-field messages (validation `422`, duplicate email `409`) look like:

```json
{"detail": "Validation failed", "errors": {"password": "Password must contain at least one digit"}}
```

To protect a route, depend on the current user (returns the `User` model, or a `401`):

```python
from app.api.deps import CurrentUser

@router.get("/things")
def list_things(current_user: CurrentUser):
    ...
```

`current_user: User = Depends(get_current_user)` from the same module is equivalent.

## Tenders

Both need the bearer token and are scoped to the caller's firm.

| Endpoint | Body | Success |
| --- | --- | --- |
| `POST /api/tenders` | multipart form: `file` (PDF), optional `title` | `201` tender |
| `GET /api/tenders` | — | `200` list, newest first |

A non-PDF returns `415` and a file over `MAX_UPLOAD_SIZE_MB` (default 20) returns `413`,
both with `errors.file`. If `title` is omitted, the file name is used. Files are stored
under `backend/uploads/` (gitignored).

## Tender analysis

All need the bearer token. Another firm's tender returns `404`, the same as one that
does not exist.

| Endpoint | Body | Success |
| --- | --- | --- |
| `POST /api/tenders/{id}/analyze` | — | `200` `{tender, conditions, summary}` |
| `GET /api/tenders/{id}/conditions` | — | `200` list of conditions, in document order |
| `GET /api/tenders/{id}/report` | — | `200` `{tender, summary, results}` |
| `DELETE /api/tenders/{id}` | — | `204`; also deletes its conditions, results and PDF |

`analyze` extracts the conditions (`app/ai/extractor.py`), then checks each one against
the firm's saved company profile and past contracts (`app/ai/matcher.py`). Running it
again replaces the earlier conditions and results, so run it again after changing the
profile. The tender's `status` becomes `analyzed`, or `failed` if the PDF has no text
(`422`, e.g. a scanned PDF) or Gemini fails (`502`). A failed run keeps the earlier
analysis.

`summary` is `{met, not_met, needs_review, total, headline}`, where `headline` reads like
`"9 of 11 conditions met"`. Each item in `results` is a condition with its `status`
(`met`, `not_met` or `needs_review`) and a one-sentence `reason`.

A condition's `category` is one of `experience`, `turnover`, `liquid_assets`,
`similar_contracts`, `required_document`, `tender_security` or `other`.

How the analysis works, and why numeric conditions are checked with rules rather than
the LLM, is explained in [backend/app/ai/README.md](backend/app/ai/README.md).

Without `GEMINI_API_KEY` in `.env` (fallback mode), the conditions come from
`app/ai/sample_conditions.json`, numeric conditions are still checked, and text
conditions are marked `needs_review`. Nothing goes over the network, so the demo works
offline.

## Company profile

All need the bearer token and only touch the caller's own firm.

| Endpoint | Body | Success |
| --- | --- | --- |
| `GET /api/profile` | — | `200` profile (an empty one is created on first use) |
| `PUT /api/profile` | profile fields | `200` updated profile |
| `GET /api/profile/contracts` | — | `200` list, newest first |
| `POST /api/profile/contracts` | `{title, client, value, type, year}` | `201` contract |
| `DELETE /api/profile/contracts/{id}` | — | `204` |

Money amounts are in plain currency units and are returned as strings (`"30000000.00"`).
`PUT` replaces the whole profile, so send every field.

## Common tasks

```
pytest                                         # run tests (from backend/)
alembic revision --autogenerate -m "message"   # new migration after changing models
alembic upgrade head                           # apply migrations
```

New models must be imported in `app/models/__init__.py` so Alembic can see them.

## Live e-GP notices

```
python -m app.scripts.import_notices --egp             # from backend/, 4 pages of 50
python -m app.scripts.import_notices --egp --pages 10
```

Reads the public "All tenders" list on e-GP (no login), stores each live notice with
`source="egp"` and the e-GP tender ID, and links back to e-GP for the full notice.
Importing again updates notices instead of copying them. With `EGP_SYNC_HOURS` above 0
the API also imports on that schedule. What was checked in e-GP's terms first, and how
the load is kept light, is at the top of `backend/app/discovery/egp.py`.

## Sign in with Google / Apple

| Endpoint | Body | Success |
| --- | --- | --- |
| `GET /api/auth/providers` | — | `200` `{google_client_id, apple_client_id, apple_redirect_uri}` (null = off) |
| `POST /api/auth/google` | `{credential, firm_name?}` | `200` `{access_token}` |
| `POST /api/auth/apple` | `{id_token, firm_name?}` | `200` `{access_token}` |

The ID token from Google or Apple is checked against the provider's published keys,
issuer and audience. A returning user is matched on the provider's user id, then on a
verified email (which links the accounts). A new user gets `422` with a `firm_name`
field error until a firm name is sent. Set `GOOGLE_CLIENT_ID` and/or `APPLE_CLIENT_ID`
in `.env` to switch the buttons on; until then they say the provider is not set up.

## Deadline reminder emails

Each user gets one email when saved tenders they are still working on (`interested` or
`preparing`) are `REMINDER_DAYS` (default 7, 3 and 1) days from closing. Every
reminder is logged in `reminder_logs`, so none is sent twice. The API checks every
`REMINDER_CHECK_MINUTES`.

| Endpoint | Body | Success |
| --- | --- | --- |
| `GET /api/notifications/settings` | — | `200` `{email, email_reminders, reminder_days, delivery, server_enabled}` |
| `PUT /api/notifications/settings` | `{email_reminders}` | `200` settings |
| `POST /api/notifications/test` | — | `200` sends the reminder email now |

Without `SMTP_HOST` in `.env`, emails are saved to `backend/outbox/` as `.eml` files.

## Mobile app

The frontend is an installable app (PWA): `public/manifest.webmanifest`, icons in
`public/icons/`, and a service worker (`public/sw.js`) that lets it open offline. On a
phone it shows a tab bar at the bottom. Install it from Chrome or Edge ("Install app"
in the top bar or the browser menu) or, on an iPhone, Safari's Share → Add to Home
Screen. The service worker runs in the built app (`npm run build`, then serve `dist/`)
on `https://` or `localhost`; a phone needs the site served over HTTPS.

## Android app

`frontend/android/` is a Capacitor project that wraps the built web app in a real
Android app (`com.tendersathi.app`). It talks to the same backend.

```
cd frontend
npm run android:build    # builds dist/, syncs it, runs Gradle -> android-build/TenderSathi-debug.apk
npm run android:open     # open the project in Android Studio (run on an emulator or phone)
```

Needs the Android SDK and JDK 21 (Android Studio installs both); the build script finds
them, or set `ANDROID_HOME` and `JAVA_HOME`.

Using it on a phone:

1. Start the backend so other devices can reach it:
   `uvicorn app.main:app --host 0.0.0.0 --port 8000` (allow it through the firewall).
2. Install the APK on the phone (copy it over, or `adb install`), on the same Wi-Fi.
3. On the sign-in screen tap **Change** next to *Server* and enter the computer's
   address, e.g. `192.168.0.105:8000`. The emulator's default, `10.0.2.2:8000`, needs no change.

`CORS_ORIGINS` must include `http://localhost`, the origin the app runs on. In the app,
links to other sites open in the browser, the back button goes back, CSV reports open
Android's share sheet, and Google / Apple sign-in are hidden (they don't allow sign-in
inside an app's web view); use email and password.
