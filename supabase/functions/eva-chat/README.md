# eva-chat

Stateless, authenticated proxy between the EvaHealth app and Claude (`claude-opus-5-5`).

Only called when the user has explicitly enabled **cloud Eva replies** in
Profile → Privacy. By default Eva answers entirely on-device.

## Request

`POST /functions/v1/eva-chat` with `Authorization: Bearer <supabase user JWT>`.

```json
{
  "question": "Why have I been tired lately?",
  "context": { "personalised": true, "cycle": { "...": "..." }, "sources": ["..."] },
  "history": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }],
  "isMinor": false
}
```

`context` is the minimised `EvaContext` built on-device by `lib/eva/context.ts`:
no name, no date of birth, notes only when asked about.

## Response

`{ "reply": "..." }` or `{ "error": "..." }` with 400 / 401 / 429 / 502 / 503.

## Guarantees

- User id comes from the verified JWT, never the body.
- Per-user daily limit (`EVA_DAILY_LIMIT`, default 60) via `eva_usage_increment`.
- Request content is never stored or logged.
- Size limits: question 2 000 chars, context 24 KB, last 8 history turns.
- Server-side refusal fallback enabled (`fallbacks: "default"`); a final refusal
  returns a safe, fixed reply.

## Secrets

```
supabase secrets set ANTHROPIC_API_KEY=... EVA_DAILY_LIMIT=60 EVA_ALLOWED_ORIGIN=https://your.app
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided
automatically. Apply `supabase/migrations/` before deploying.
