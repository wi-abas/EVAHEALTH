# Architecture

EvaHealth separates **collection → storage → processing → pattern detection →
AI interpretation → presentation**. Everything health-related below the UI is
pure TypeScript with no React/React Native imports, and is unit tested.

```
app/                     Screens (Expo Router)
  (tabs)/index.tsx       Home — answers the five daily questions
  (tabs)/cycle.tsx       Calendar, flow logging, stats, history
  (tabs)/insights.tsx    Trends, phase comparison, findings
  (tabs)/chat.tsx        Eva
  (tabs)/profile.tsx     Profile hub
  onboarding.tsx         Consent, age gate, cycle basics
  check-in.tsx           Daily check-in (modal)
  log-period.tsx         Quick period logging (modal)
  health-profile.tsx · medications.tsx · notes.tsx · summary.tsx · privacy.tsx

components/
  ui/                    Design-system primitives (Text, Card, Button, …)
  cycle/ charts/ home/ insights/ eva/   Feature components

context/
  health-store.tsx       Loads/persists HealthData; memoises derived state
  theme-context.tsx      Persisted theme preference

lib/                     ── no React below this line ──
  domain/                Dates, types, symptom catalogue, validation, stats
  cycle/engine.ts        Periods → cycles → stats → predictions/phase/irregularity
  cycle/calendar.ts      Per-day calendar markers
  insights/engine.ts     Windows, week-over-week, correlations, phase patterns
  insights/suggestions.ts  "What to track today"
  eva/safety.ts          Deterministic emergency/crisis/scope triage
  eva/context.ts         Minimised, consent-aware context for Eva
  eva/local-responder.ts On-device grounded answers + glossary
  eva/eva.ts             Orchestrator: triage → context → cloud or local
  eva/cloud-client.ts    Authenticated call to the edge function
  cloud/session.ts       Anonymous Supabase Auth session
  storage/               Schema, migrations, repository, device adapter
  store/mutations.ts     Every state change, validated
  export/export.ts       JSON export + appointment summary

supabase/
  functions/eva-chat     Stateless Claude proxy (JWT, rate limit, no storage)
  migrations/            RLS lock-down, usage counter
```

## Key decisions

- **Calendar days, not timestamps.** Records are keyed by local `YYYY-MM-DD`
  so entries never shift with time zones or DST.
- **Periods are derived.** Users log individual bleeding days; periods,
  cycles and statistics are computed. Editing one day can never leave an
  inconsistent start/end pair.
- **Uncertainty is first-class.** Predictions carry a window that widens for
  later cycles and a confidence level. Ovulation-dependent phases are always
  downgraded. Late periods are reported as late, never silently rolled forward.
- **Insights are labelled.** Every insight is an observation, correlation,
  pattern, change or signal, carries its evidence and n, and is phrased
  without causation.
- **The LLM interprets; it never computes.** Numbers come from the engines.
  Eva's cloud model only receives the computed, minimised context.
- **Safety before models.** Emergencies are handled by fixed copy on-device.

## Testing

`npm test` runs the vitest suite over `lib/` (domain, cycle, insights, Eva,
storage, store, export, cloud session). `npm run check` runs typecheck, lint
and tests.
