# Security & Privacy

EvaHealth processes special-category data (GDPR Art. 9): menstrual,
reproductive, emotional and physical health information, including from
users aged 16–17. This document records how the app protects it today and
what is still open.

## Data flow

```
 ┌────────────── device ──────────────┐
 │ UI ─► mutations (validated) ─► HealthData (AsyncStorage)          │
 │            │                                                       │
 │            ▼                                                       │
 │  cycle engine · insights engine  (deterministic, tested)          │
 │            │                                                       │
 │            ▼                                                       │
 │  Eva: safety triage ─► context builder (minimised) ─► local reply │
 └────────────────────────────────────┬───────────────────────────────┘
                                      │ only if user enabled "Cloud replies"
                                      ▼
                  Supabase Edge Function `eva-chat` (JWT required)
                                      │  no storage, no content logging
                                      ▼
                              Claude API (claude-opus-5-5)
```

## What is in place

| Area | Control |
| --- | --- |
| Data minimisation | Local-first; no account; no server copy of health records |
| Consent | Separate, explicit, never pre-ticked health-data consent at onboarding; timestamped; withdrawable by deleting data |
| Age | 16+ gate at onboarding; 16–17 flagged as minors → youth helplines, extra guidance |
| AI context | Personal context toggle; cloud replies off by default and opt-in via explicit dialog; turning context off forces cloud off |
| Minimisation to cloud | No name, no birth date (age band only), notes only when asked about, topical retrieval of ≤14 days |
| Emergencies | Deterministic on-device triage before any model call; fixed reviewed copy with 112 / 116 123 / 116 111 |
| Edge function | Verifies Supabase JWT; user id from token only; request size limits; per-user daily rate limit; stores and logs nothing about content |
| Database | Legacy permissive `messages` RLS removed (`20261129000000_lock_down_messages.sql`); `eva_usage` service-role only, 30-day pruning |
| Portability | Full JSON export (Profile → Privacy) |
| Erasure | One-step delete of all on-device data + cloud identity |
| Integrity | Versioned schema, tested migrations, malformed records dropped, corrupt payloads backed up rather than destroyed |

## Open items (must close before public launch)

1. **Encryption at rest.** AsyncStorage relies on OS sandboxing/device
   encryption only. Replace `lib/storage/device-storage.ts` with `expo-sqlite`
   + SQLCipher, key held in `expo-secure-store`. The `StorageAdapter`
   interface isolates this change.
2. **Legacy `messages` rows.** The lock-down migration does not delete
   existing rows. Review whether any real user data exists, then purge it
   and drop the table.
3. **Legal review.** DPIA; privacy notice (`lib/content/privacy.ts` is draft
   copy, version `2026-11-draft`); lawful basis; processor agreements
   (Supabase, Anthropic); international transfers; data retention schedule.
4. **Age of digital consent.** Varies by EU member state (13–16). Confirm
   whether parental consent is required for 16–17s in target markets.
5. **Medical Device Regulation.** Cycle predictions and fertile-window
   estimates are presented as informational and explicitly not for
   contraception. Any feature intended for diagnosis, contraception or
   treatment decisions requires an MDR qualification assessment first.
6. **App lock.** Optional biometric/PIN lock for the app on shared devices.
7. **Supabase project settings.** Enable anonymous sign-ins, set
   `EVA_ALLOWED_ORIGIN`, schedule `eva_usage_prune()`, and enable CAPTCHA /
   abuse protection on anonymous sign-up.

## Reporting

Security issues: contact the maintainers privately; do not open a public issue.
