import { createClient } from '@supabase/supabase-js';

const defaultSupabaseUrl = 'https://oeznajfenjlkcmghhyzk.supabase.co';
const defaultSupabaseAnonKey = 'sb_publishable_HxSr7eOV1j9AOMHF25vJkg_VLX8LSnY';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || defaultSupabaseUrl;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || defaultSupabaseAnonKey;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');
  }

  return supabase;
}
