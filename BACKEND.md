# afterclass. backend — Phase 1: authentication & profiles

The existing static frontend is unchanged visually. A small Node server
(no framework, Node ≥ 18 + the `pg` driver) now serves the frontend and a
JSON auth API from the same origin, backed by PostgreSQL.

## Quick start (Docker)

```bash
cp .env.example .env   # set POSTGRES_PASSWORD, APP_DB_PASSWORD, APP_PUBLIC_URL, mail webhook
docker compose up --build
```

Open http://localhost:8000 — register an account, verify it via the
emailed link, then sign in.

## Quick start (existing PostgreSQL)

Prerequisites: PostgreSQL 17 reachable, Node ≥ 18.

```bash
npm install
export DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/afterclass
export APP_DB_PASSWORD='a-strong-role-password'
npm run migrate      # creates tables, roles, indexes and RLS policies (idempotent)
npm run seed:demo    # optional: demo@afterclass.school / password123
npm start            # serves frontend + API on PORT (default 8000)
```

`APP_DATABASE_URL` defaults to `DATABASE_URL`; in production point it at
the least-privilege `afterclass_app` role (created by the migration) so
profile queries are constrained by Row Level Security.

## How it works

- **Passwords** are hashed with scrypt (per-password salt, timing-safe
  comparison). Minimum length 8, enforced on client and server.
- **Sessions** are random tokens in an `HttpOnly; SameSite=Lax` cookie;
  only SHA-256 hashes are stored (`sessions` table, 7-day expiry).
  The frontend keeps a localStorage flag only to know it should
  re-validate the cookie against `GET /api/auth/me` on reload —
  protected pages never open on the flag alone.
- **Email verification & password recovery** use single-use, hashed,
  expiring tokens (`email_tokens`): verification links expire in 24h,
  reset links in 1h. Resetting a password revokes all sessions.
  Forgot/resend endpoints always answer generically (no account
  enumeration), and login/register are rate-limited.
- **Authorization in layers:** API routes derive the user from the
  session (never from client-supplied ids); profile reads/writes go
  through the `afterclass_app` role inside a transaction that sets
  `app.current_user_id`, and RLS policies on `profiles`/`users`
  restrict that role to the user's own rows.
- **Secrets** live only in environment variables on the server
  (`DATABASE_URL`, passwords, mail webhook). Nothing privileged is in
  frontend JavaScript. `.env`, `node_modules/` and `server/outbox.log`
  are git-ignored and docker-ignored.
- **Email delivery:** set `MAIL_WEBHOOK_URL` (+ `MAIL_WEBHOOK_SECRET`)
  to POST `{to, subject, text}` to your provider. Without it, mail is
  written to `server/outbox.log` — a development fallback only.

## API (same origin)

| Method | Route | Notes |
|---|---|---|
| POST | `/api/auth/register` | creates user + profile, sends verification email |
| POST | `/api/auth/login` | verifies credentials + verified email, sets session cookie |
| POST | `/api/auth/logout` | destroys session, clears cookie |
| GET | `/api/auth/me` | current user + profile (401 when signed out) |
| POST | `/api/auth/forgot-password` | generic response; emails reset link |
| POST | `/api/auth/reset-password` | `{token, password}`; revokes all sessions |
| GET/POST | `/api/auth/verify-email` | GET follows the emailed link and redirects back to the app |
| POST | `/api/auth/resend-verification` | generic response; emails a fresh link |
| GET/PATCH | `/api/me/profile` | own profile only (RLS-enforced) |
| GET | `/api/health` | `{ok, db}` |

## Not yet (next phases)

Posts, stories and messaging still run on the existing local demo data.
They will move behind the same authenticated API in later phases.
