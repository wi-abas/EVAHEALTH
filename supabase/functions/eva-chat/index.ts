import { serve } from 'https://deno.land/std@0.203.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

type RequestBody = {
  userId: string;
  message: string;
};

serve(async (req) => {
  try {
    const body = (await req.json()) as RequestBody;
    const userId = body.userId ?? 'anonymous';
    const reply = `I hear you. Based on your recent patterns, try a gentle wind-down and a magnesium-rich dinner tonight. When the LLM is connected, I'll personalize this further.`;

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey);
      await supabase.from('messages').insert({
        user_id: userId,
        role: 'assistant',
        content: reply,
      });
    }

    return new Response(JSON.stringify({ reply }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Invalid request' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
