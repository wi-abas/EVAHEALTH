/**
 * Minimal Supabase REST/Auth helpers (no SDK dependency).
 *
 * Cloud features are optional. When these env vars are unset the app runs
 * fully on-device and every cloud call is skipped.
 */
export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const cloudConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export function supabaseEndpoint(path: string) {
  return `${SUPABASE_URL}${path}`;
}

/** Headers for a request made as the signed-in user. Never send the anon key as a bearer for user data. */
export function userHeaders(accessToken: string) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };
}
