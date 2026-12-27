# afterclass. × Supabase — integration status

**Status: URL configured and verified · migration ready to apply · flip pending.**

- Project: `https://fmszeiqsgjznjoleolzi.supabase.co` (in `js/config.js`)
- Publishable key verified against the project (Auth health 200; bogus key 401)
- `profiles` table does **not** exist in the project yet (`PGRST205`) —
  migration `0001` still needs to be run (step 2 below)
- `authProvider` in `js/config.js` is still `'custom'`, so the working
  Phase-1 Node backend (`server/`, see `BACKEND.md`) remains authoritative
  until the flip in step 4

## Already in place

- `js/config.js` — public config (Project URL + publishable key). The
  publishable key is public by design; **never** put a service-role key
  or database password in frontend code.
- `js/supabase-client.js` — reusable Supabase v2 client, created when a
  valid URL is configured.
- `js/app.js` — Supabase branches for login, register, demo sign-in,
  logout, session restore (`getSession` + `onAuthStateChange`, incl.
  `PASSWORD_RECOVERY`), forgot/resend/reset, profile fetch and
  Settings sync. They activate only when `authProvider === 'supabase'`;
  until then every existing custom-backend flow is unchanged.
- `supabase/migrations/0001_profiles_auth.sql` — `profiles`,
  `profile_education` (visibility enforced by RLS), `friendships`,
  signup trigger auto-creating profile rows, and the `avatars` /
  `post-media` / `story-media` storage buckets with own-folder write
  policies and size/MIME limits. **Validated locally** against stub
  Supabase schemas (trigger, RLS visibility, cross-user write denial,
  storage folder policies all proven).

## Remaining activation steps

1. ✅ Project URL configured in `js/config.js`; key verified.
2. ⬜ **Run the migration** — Supabase dashboard →
   [SQL Editor](https://supabase.com/dashboard/project/fmszeiqsgjznjoleolzi/sql/new)
   → paste `supabase/migrations/0001_profiles_auth.sql` → Run
   (or `supabase db push` with the CLI).
3. ⬜ **Auth settings** — Authentication → Providers → Email: enable
   "Confirm email". Authentication → URL Configuration: Site URL +
   redirect URLs `http://localhost:8000/**` and your Vercel domain.
4. ⬜ **Flip the provider** — set `authProvider: 'supabase'` in
   `js/config.js` (tell me and I'll do it), create the demo/test
   users (dashboard → Authentication → Users → Add user, tick
   "Auto Confirm User" for test accounts you created yourself).
5. ⬜ **Test matrix** — register → verify email → login → reload
   (session persists) → edit profile/education → avatar upload →
   logout → password recovery → cross-user access denied.

Later phases (friends, posts, comments, reactions, conversations +
Realtime, stories/views, notifications, reports/blocks) get their own
numbered migrations with RLS, following the same pattern.

## Security ground rules

- The publishable key is public by design; **Row Level Security is the
  boundary** — every browser-accessible table has policies, and no
  policy trusts client-supplied user ids over `auth.uid()`.
- Service-role key / database password: server-side scripts only, via
  environment variables, never committed, never in `js/`.
- Deploy target: Vercel (static frontend). The custom Node server in
  `server/` is retired once Supabase auth + profiles pass testing.
