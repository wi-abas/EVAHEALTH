# EvaHealth — Technical Assessment (Nov 2026)

Snapshot of the repository at commit `f07e025`, before the P0–P4 work began.

## 1. Repository assessment

| Area | Finding |
| --- | --- |
| Framework | Expo SDK 54, React Native 0.81, React 19, Expo Router 6 (file-based), New Architecture + React Compiler enabled |
| Language | TypeScript (strict) |
| Navigation | `app/(tabs)`: Home, Chat, Calendar, Settings. Root stack + unused `modal.tsx` |
| State | Only a theme-preference context (not persisted) |
| Persistence | None on device. Chat used Supabase REST directly |
| Backend | Supabase REST + one Edge Function (`eva-chat`) returning a hard-coded reply |
| Tests | None |
| Dependencies | `node_modules` not installed; lint clean; `tsc` failed on Deno files |

## 2. Architecture map (before)

```
app/(tabs)/index.tsx     static mock home (hard-coded "Anna", fake chart)
app/(tabs)/chat.tsx      chat UI → lib/chat-service.ts → Supabase REST /messages
                                                      → /functions/v1/eva-chat
app/(tabs)/calendar.tsx  placeholder
app/(tabs)/settings.tsx  hard-coded profile + theme switch
lib/supabase.ts          anon key used as Bearer token
supabase/messages.sql    messages table, RLS `using (true)`
```

## 3. Product functionality assessment

| Module | Status before |
| --- | --- |
| Dashboard | Visual mock only. All data fabricated |
| Cycle tracking | Not implemented |
| Symptom / mood tracking | Not implemented |
| Health intelligence | Not implemented |
| Eva AI | UI shell; backend returns a fixed string that *claims* to see patterns it cannot see |
| Health profile | Hard-coded profile, no data export/deletion |

## 4. Security & privacy assessment

Critical issues found:

1. **`messages` RLS policies allow any client to read and insert every row** (`using (true)` / `with check (true)`). Anyone holding the public anon key could read all users' chat history — which for this product means reproductive-health conversations.
2. **No authentication.** `user_id` was a client-supplied string (`'current-user-id'`).
3. **Edge function trusts `userId` from the request body** and writes with the service-role key — any caller can write into any user's history.
4. **Fabricated personal claims.** The placeholder reply ("Based on your recent patterns…") presents invented personalised insight as real.
5. No consent flow, no age gate, no export, no deletion, no retention policy.

## 5. Decisions taken

- **Local-first.** Health records live on the device by default. Nothing leaves the device unless the user explicitly enables cloud Eva AI. This is the strongest data-minimisation position available and lets us ship the core product without a backend.
- **Deterministic domain layer** (`lib/domain`, `lib/cycle`, `lib/insights`, `lib/eva`) in pure TypeScript with no React/RN imports, fully unit tested.
- **Versioned storage schema with migrations** so on-device data survives app upgrades.
- **Eva AI is two layers:** a deterministic, on-device context builder + safety triage, and an optional LLM edge function that only receives a minimised, structured summary and requires a real Supabase Auth JWT.
- **Supabase schema rewritten** with `auth.uid()`-scoped RLS. The old permissive policies are dropped.

## 6. Prioritised roadmap

| Priority | Item | Status |
| --- | --- | --- |
| P0 | Tooling, tests, design system, domain models, storage + migrations, consent & age gate | **Done** |
| P1 | Cycle tracking: period logging, history, predictions with ranges, phase estimates, irregularity | **Done** |
| P2 | Daily check-ins: mood, energy, sleep, pain, symptoms, notes | **Done** |
| P3 | Insights: trends, phase patterns, correlations, weekly changes | **Done** |
| P4 | Eva AI: grounded context, safety triage, secure edge function | **Done** (edge function not yet deployed) |
| P0-next | Encryption at rest (SQLCipher via `expo-sqlite` + key in `expo-secure-store`) | **Open** |
| P0-next | Supabase Auth + optional encrypted sync | **Open** |
| P0-next | Legal review: GDPR Art. 9, DPIA, age of digital consent per member state (13–16), MDR qualification | **Open** |
| P5 | Apple Health / wearables, PDF reports, appointment prep | Later |

## 7. Implementation sequence

1. Tooling and test harness
2. Design tokens + UI primitives
3. Domain types + validation
4. Cycle engine (tests first-class)
5. Storage with migrations
6. App store + onboarding/consent
7. Cycle tab → Check-in → Home → Insights
8. Eva AI (context, safety, local responder, edge function)
9. Profile, export, deletion
10. Supabase schema hardening, docs
