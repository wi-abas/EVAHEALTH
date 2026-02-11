import { getSupabaseHeaders, supabaseEndpoint, SUPABASE_URL } from '@/lib/supabase';

type ChatMessage = {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
};

export async function fetchMessages(userId: string) {
  if (!SUPABASE_URL || !userId) {
    return [] as ChatMessage[];
  }

  const url = supabaseEndpoint(
    `/rest/v1/messages?user_id=eq.${encodeURIComponent(userId)}&select=id,user_id,role,content,created_at&order=created_at.asc`
  );

  const response = await fetch(url, {
    headers: getSupabaseHeaders(),
  });

  if (!response.ok) {
    return [] as ChatMessage[];
  }

  const data = (await response.json()) as ChatMessage[];
  return data ?? [];
}

export async function insertUserMessage(userId: string, content: string) {
  if (!SUPABASE_URL || !userId) {
    return null;
  }

  const url = supabaseEndpoint('/rest/v1/messages');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      ...getSupabaseHeaders(),
      Prefer: 'return=representation',
    },
    body: JSON.stringify({
      user_id: userId,
      role: 'user',
      content,
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as ChatMessage[];
  return data[0] ?? null;
}

export async function sendChatToEva(userId: string, message: string) {
  if (!SUPABASE_URL) {
    return null;
  }

  const url = supabaseEndpoint('/functions/v1/eva-chat');
  const response = await fetch(url, {
    method: 'POST',
    headers: getSupabaseHeaders(),
    body: JSON.stringify({
      userId,
      message,
    }),
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as { reply: string };
}
