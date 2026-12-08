# Putting TenderSathi online (free)

Once these steps are done, the website and the Android app work from any
phone or computer, and every account, saved tender and uploaded PDF is
kept online.

| Part | Where | Cost |
|---|---|---|
| Database | [Neon](https://neon.com) free plan: Postgres, 1 GB, kept forever | free, no card |
| Backend API | [Render](https://render.com) free web service, Oregon (US) | free |
| Website | Render free static site (worldwide CDN) | free |

Render's own free database is deleted after 30 days, so the database is on
Neon instead.

## 1. Push the code to GitHub

Render builds from the GitHub repository (`Nayeem135/TenderSathi`), so the
latest code must be pushed first. `render.yaml` in the repository root
tells Render what to build.

## 2. Create the database on Neon

1. Sign up at https://neon.com (a GitHub or Google account works).
2. **Create project**: name `tendersathi`, Postgres 17, region
   **AWS US West 2 (Oregon)** (the same region as the backend, so every
   database query stays short).
3. On the project dashboard, click **Connect** and copy the connection
   string. It looks like
   `postgresql://neondb_owner:...@ep-...ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.
   Keep it secret: it is the database password.

## 3. Create both services on Render

1. Sign up at https://render.com **with GitHub**, and allow Render to see
   the TenderSathi repository.
2. **New → Blueprint**, pick the repository. Render reads `render.yaml` and
   shows two services: `tendersathi-api` and `tendersathi`.
3. Fill in the values it asks for:
   - `DATABASE_URL`: the Neon connection string from step 2. If this
     computer is linked with `neon init`, it is the `DATABASE_URL` line in
     the root `.env`.
   - `DATABASE_URL_UNPOOLED`: Neon's direct address (the line of that name
     in `.env`, or "Connection pooling" off in Neon's Connect dialog).
   - `GEMINI_API_KEY`: the Gemini key (empty = sample conditions).
   - `BREVO_API_KEY` and `SMTP_FROM`: leave empty for now (see step 6).
4. Click **Apply**. The first build takes about 5 to 10 minutes. The backend
   creates its tables in Neon by itself when it starts.
5. Open `https://tendersathi-6pos.onrender.com`, register, and sign in.

If Render gave a service a different address (for example
`tendersathi-api-ab12.onrender.com`, because the name was taken), put the
real addresses into `render.yaml` (`CORS_ORIGINS`, `APP_URL`,
`VITE_API_URL`) and into `VITE_NATIVE_API_URL` in `frontend/.env`, then push
again.

### If the tender check says "Google refused the Gemini request"

Google decides where a request comes from by the server's internet address,
and it refuses Gemini requests from Render's Singapore servers ("User
location is not supported for the API use"), even though Singapore is on
its list of supported countries. That is why the backend runs in Oregon.
Render can't move an existing service to another region, so a backend
made in Singapore has to be made again:

1. In Render, open `tendersathi-api` → **Settings** → **Delete Web
   Service**. (Copy its environment values first; `render.yaml` asks for
   them again. The database is on Neon and is not touched.)
2. Open the Blueprint and click **Manual sync**. Render creates
   `tendersathi-api` again, now in Oregon, and asks for the values from
   step 3 above.
3. If the new address is different, update the addresses as described
   above, push, and rebuild the website.

A Singapore database still works with an Oregon backend; each query just
takes about 0.2 seconds longer. To run the tender check before then, start
the backend on your own computer: Gemini accepts requests from there.

## 4. Tenders on the dashboard

The backend reads live tenders from e-GP every 6 hours (`EGP_SYNC_HOURS`),
starting 15 seconds after it wakes up. To load the sample notices into the
online database instead, run this once on your computer, with the Neon
address:

```powershell
cd backend
$env:DATABASE_URL = "postgresql://...neon.tech/neondb?sslmode=require"
.\.venv\Scripts\python -m app.scripts.import_notices
```

## 5. The Android app

The app now talks to `https://tendersathi-api.onrender.com` by default
(`VITE_NATIVE_API_URL` in `frontend/.env`). Build the APK with
`npm run android:build` in `frontend/` and install it on any phone. The
address can still be changed on the sign-in screen.

## 6. Optional

- **Reminder emails.** Render's free plan blocks email servers (SMTP), so
  emails go through Brevo's web API instead (free, 300 emails a day).
  1. Sign up at https://www.brevo.com.
  2. Add and verify a sender address.
  3. Create an API key.
  4. In Render, set `BREVO_API_KEY` and `SMTP_FROM` on `tendersathi-api`, for example
     `SMTP_FROM=TenderSathi <you@gmail.com>`.
- **No waiting after a quiet spell.** A free backend sleeps after 15
  minutes without visitors, and the next visit waits about a minute while
  it wakes. To keep it awake (and the reminder and e-GP jobs running), add a
  free job at https://cron-job.org that opens
  `https://tendersathi-api.onrender.com/health` every 10 minutes. One
  service awake all month fits in Render's 750 free hours.
- **Sign in with Google.** Add `https://tendersathi-6pos.onrender.com` as an
  authorised JavaScript origin of the Google client, and set
  `GOOGLE_CLIENT_ID` on `tendersathi-api`.

## Limits of the free plans

- Neon: 1 GB in total. Uploaded PDFs are kept in the database
  (`STORE_FILES_IN_DB`), because Render's free disk is wiped on every
  restart, so roughly 50 to 100 tender PDFs fit next to the data.
- Render: 512 MB memory, and the backend sleeps when idle (see above).
- The online database starts empty: accounts made on your own computer are
  not copied over.
