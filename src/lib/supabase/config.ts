export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// Supabase's newer "publishable" key, or the legacy anon key. Safe for the browser.
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Without keys the site runs in preview mode on a bundled catalog snapshot. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
