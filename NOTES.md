# EvaHealth — Working Notes

_Last updated 2026-11-29._

## Status

| Module | State |
| --- | --- |
| P0 Foundation | Done: design system, typed domain, validated mutations, versioned storage + migrations, onboarding with consent and 16+ age gate |
| P1 Cycle | Done: day-level flow logging, derived periods/cycles, predictions with windows + confidence, phase estimates, age-aware irregularity signals |
| P2 Check-ins | Done: mood, energy, sleep hours/quality, pain 0–10, categorised symptoms, notes |
| P3 Insights | Done: 14/30-day trends, week-over-week changes, phase comparison, symptom-phase patterns, correlations |
| P4 Eva AI | Done: on-device triage + grounded responder; optional secure Claude proxy |
| Profile | Done: health profile, medications, notes, appointment summary, privacy/export/delete |

Verified by driving the web build end-to-end (onboarding → check-in → all
tabs → Eva → reload persistence) with zero console errors.

## Must do before launch

See [docs/SECURITY.md](docs/SECURITY.md) → Open items. In short: encryption at
rest (SQLCipher), purge legacy `messages` rows, legal/DPIA review, age-of-
consent check per country, MDR assessment, app lock.

## Not verified

- The edge function has been type-checked against `@anthropic-ai/sdk@1.14.0`
  and `@supabase/supabase-js@2.119.2` but **not deployed or run** — no
  Supabase project or Anthropic key was available.
- iOS/Android simulators were not run; only the web build was driven.

## Conventions

- Health logic lives in `lib/` with no React imports and must have tests.
- Dates are local calendar days (`YYYY-MM-DD`).
- Never present an estimate as certain; never phrase a correlation as a cause.
- Phase colours are a validated colourblind-safe set — re-validate before changing.
