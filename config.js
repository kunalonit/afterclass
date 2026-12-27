/* ============================================================
   afterclass. — public frontend configuration
   The Supabase publishable key is PUBLIC by design (it is meant
   to ship in browser code; Row Level Security protects the data).
   NEVER put a service-role key, secret key, or database password
   in this file or anywhere in frontend code.
   ============================================================ */
window.AFTERCLASS_CONFIG = {
  // Project URL from Supabase → Settings → API.
  supabaseUrl: 'https://fmszeiqsgjznjoleolzi.supabase.co',
  supabasePublishableKey: 'sb_publishable_-IoYDkNsaUA2GdgQrk1Iqg_4Loe1_VM',
  // 'custom'  = Phase-1 Node/PostgreSQL backend in server/ (current default)
  // 'supabase' = Supabase Auth/Postgres (activate after the URL above is set
  //              and supabase/migrations/0001_profiles_auth.sql has been applied)
  authProvider: 'custom',
  demoEnabled: true
};
