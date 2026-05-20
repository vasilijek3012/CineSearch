import { createClient } from '@supabase/supabase-js';

let _adminClient;

export function adminSupabase() {
  _adminClient ??= createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
  );
  return _adminClient;
}

/** Returns a Supabase client that sends requests as the given user (RLS applies). */
export function userSupabase(accessToken) {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${accessToken}` } } },
  );
}
