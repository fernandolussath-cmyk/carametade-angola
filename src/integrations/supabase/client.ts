// Supabase client for Carametade Angola.
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

// Carametade has one authoritative backend: the Biblioteca Supabase project.
// Do not let hosting-specific VITE_/process environment variables silently
// redirect the production app to another Supabase project.
const CARAMETADE_SUPABASE_URL = 'https://dzoespmocecwljecbdgx.supabase.co';
const CARAMETADE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_nMq5XISa5X_kLiUnX9hAdA_pZzWNkCh';

function createSupabaseClient() {
  return createClient<Database>(CARAMETADE_SUPABASE_URL, CARAMETADE_SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
        );

        if (init?.headers) {
          new Headers(init.headers).forEach((value, key) => headers.set(key, value));
        }

        // The publishable key is supplied through the apikey header. Avoid
        // sending it as an Authorization bearer token with the modern key format.
        if (headers.get('Authorization') === `Bearer ${CARAMETADE_SUPABASE_PUBLISHABLE_KEY}`) {
          headers.delete('Authorization');
        }
        headers.set('apikey', CARAMETADE_SUPABASE_PUBLISHABLE_KEY);

        return fetch(input, { ...init, headers });
      },
    },
    auth: {
      storage: brokeredPreviewStorage(),
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
