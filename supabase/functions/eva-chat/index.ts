/**
 * eva-chat — stateless, authenticated proxy from the app to Claude.
 *
 * Security model
 * - Requires a valid Supabase Auth JWT (anonymous sessions are fine). The
 *   user id comes from the verified token, never from the request body.
 * - Per-user daily rate limit enforced in Postgres (eva_usage).
 * - Health context is NOT stored. Nothing about the request content is logged.
 * - Request size and shape are validated before anything is forwarded.
 * - Emergency triage happens on-device before this is ever called; the system
 *   prompt repeats the escalation rules as a second line of defence.
 */

import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

import { EVA_SYSTEM_PROMPT } from '../_shared/eva-system-prompt.ts';

const MODEL = 'claude-opus-5-5';
const DAILY_LIMIT = Number(Deno.env.get('EVA_DAILY_LIMIT') ?? '60');
const MAX_QUESTION = 2000;
const MAX_CONTEXT_BYTES = 24_000;
const MAX_HISTORY = 8;
const MAX_HISTORY_CHARS = 4000;

const CORS = {
  'Access-Control-Allow-Origin': Deno.env.get('EVA_ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

type HistoryItem = { role: 'user' | 'assistant'; content: string };
type Body = { question: string; context: Record<string, unknown>; history: HistoryItem[]; isMinor: boolean };

function parseBody(raw: unknown): Body | string {
  if (!raw || typeof raw !== 'object') return 'Invalid body';
  const b = raw as Record<string, unknown>;
  if (typeof b.question !== 'string' || !b.question.trim()) return 'Missing question';
  if (b.question.length > MAX_QUESTION) return 'Question too long';
  if (!b.context || typeof b.context !== 'object' || Array.isArray(b.context)) return 'Invalid context';
  if (new TextEncoder().encode(JSON.stringify(b.context)).length > MAX_CONTEXT_BYTES) return 'Context too large';
  const history = Array.isArray(b.history) ? b.history : [];
  const cleanHistory: HistoryItem[] = [];
  for (const h of history.slice(-MAX_HISTORY)) {
    if (!h || typeof h !== 'object') continue;
    const { role, content } = h as Record<string, unknown>;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string' && content.trim())
      cleanHistory.push({ role, content: content.slice(0, MAX_HISTORY_CHARS) });
  }
  // The conversation sent to the model must start with a user turn.
  while (cleanHistory.length && cleanHistory[0].role !== 'user') cleanHistory.shift();
  return {
    question: b.question.trim(),
    context: b.context as Record<string, unknown>,
    history: cleanHistory,
    isMinor: b.isMinor === true,
  };
}

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY from function secrets

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // 1. Authenticate.
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Unauthorized' }, 401);
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false } });
  const { data: userData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !userData.user) return json({ error: 'Unauthorized' }, 401);
  const userId = userData.user.id;

  // 2. Validate.
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  const body = parseBody(raw);
  if (typeof body === 'string') return json({ error: body }, 400);

  // 3. Rate limit (atomic increment in Postgres).
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: count, error: rlError } = await admin.rpc('eva_usage_increment', { p_user_id: userId });
  if (rlError) return json({ error: 'Service unavailable' }, 503);
  if (typeof count === 'number' && count > DAILY_LIMIT) return json({ error: 'Daily limit reached' }, 429);

  // 4. Ask Claude.
  const context = { ...body.context, isMinor: body.isMinor };
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...body.history.map((h) => ({ role: h.role, content: h.content })),
    {
      role: 'user',
      content: `<health_context>\n${JSON.stringify(context)}\n</health_context>\n\n${body.question}`,
    },
  ];

  try {
    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium' },
      system: [{ type: 'text', text: EVA_SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages,
    });

    if (response.stop_reason === 'refusal') {
      return json({
        reply:
          "I'm not able to help with that one. If it's about your health, a doctor, pharmacist or sexual health clinic is the best place to ask.",
      });
    }

    const reply = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();
    if (!reply) return json({ error: 'Empty reply' }, 502);
    return json({ reply });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Busy, try again shortly' }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: 'Upstream error' }, 502);
    return json({ error: 'Unexpected error' }, 500);
  }
});
