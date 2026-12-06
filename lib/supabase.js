// lib/supabase.js
// Factory for creating a Supabase client at runtime with URL/key from /api/auth-config.
// Never commits real key values — they come from Cloudflare Pages env vars at runtime.

import { createClient } from '@supabase/supabase-js';

export function createSupabaseClient(url, anonKey) {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export default null;
