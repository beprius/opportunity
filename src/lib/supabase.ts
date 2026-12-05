import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getConfig } from '@/config/env';

/**
 * The ONLY place where the Supabase client is created. UI components must not import this module:
 * they use the repositories of src/data (adapter layer), so the backend can be replaced.
 */
let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    const { supabaseUrl, supabaseAnonKey } = getConfig();
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // E-mail links use token_hash (see supabase/templates) → no tokens in the URL to detect.
        detectSessionInUrl: false,
        flowType: 'pkce',
        storageKey: 'opportunity-auth',
      },
    });
  }
  return client;
}
