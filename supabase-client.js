/* ============================================================
   afterclass. — reusable Supabase client (v2)
   Created once from js/config.js. Stays null until a valid
   Project URL is configured, so the site keeps working on the
   Phase-1 custom backend in the meantime (and in previews
   where the CDN script cannot load).
   ============================================================ */
(function () {
  const cfg = window.AFTERCLASS_CONFIG || {};
  const url = String(cfg.supabaseUrl || '').trim();
  const key = String(cfg.supabasePublishableKey || '').trim();

  window.supabaseClient = null;
  if (!url || !key || !/^https:\/\//i.test(url)) return;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.info('[afterclass] Supabase client skipped: CDN library not loaded (offline preview?).');
    return;
  }

  window.supabaseClient = window.supabase.createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
  console.info('[afterclass] Supabase client ready:', url);
})();
