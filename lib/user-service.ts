import { getSupabaseHeaders, supabaseEndpoint, SUPABASE_URL } from '@/lib/supabase';

type UserProfile = {
  id: string;
  email: string;
  full_name?: string | null;
  premium?: boolean | null;
};

export async function fetchUserProfile(userId: string) {
  if (!SUPABASE_URL || !userId) {
    return null;
  }

  const url = supabaseEndpoint(
    `/rest/v1/users?id=eq.${encodeURIComponent(userId)}&select=id,email,full_name,premium`
  );
  const response = await fetch(url, {
    headers: getSupabaseHeaders(),
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as UserProfile[];
  return data[0] ?? null;
}
