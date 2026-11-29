# EvaHealth

A personal health intelligence app for women aged 16–30. Track your cycle,
symptoms, mood, energy and sleep; see patterns explained in plain language;
and prepare better questions for your doctor.

EvaHealth is **local-first**: your health data stays on your device. Eva, the
built-in companion, answers on-device by default and only uses the cloud if
you explicitly turn that on.

> EvaHealth is for information and self-tracking. It does not diagnose, treat
> or prevent any condition, and its predictions must not be used as
> contraception.

## Run it

```bash
npm install
npm start          # then press i / a / w for iOS, Android or web
```

## Check it

```bash
npm test           # unit tests (vitest) for all health logic
npm run typecheck
npm run lint
npm run check      # all three
```

## Optional: cloud Eva replies

The app works fully without a backend. To enable cloud replies:

1. Create a Supabase project and enable **Anonymous sign-ins**.
2. Apply `supabase/migrations/`.
3. `supabase secrets set ANTHROPIC_API_KEY=...` and deploy
   `supabase/functions/eva-chat`.
4. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
5. In the app: Profile → Privacy → Cloud replies.

## Docs

- [Architecture](docs/ARCHITECTURE.md)
- [Security & privacy](docs/SECURITY.md) — including open pre-launch items
- [Assessment & roadmap](docs/ASSESSMENT.md)

## Licence

All rights reserved. The code is visible for viewing only. See [LICENSE](LICENSE).
