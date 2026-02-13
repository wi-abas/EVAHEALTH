# Eva Health - Session Notes

## Summary

- The app is an Expo Router project with a custom Eva Health UI.
- Tabs now: Home, Chat, Calendar, Settings.
- Explore tab removed.
- Custom Home screen matches your spec (header logo, AI card, tips list, progress chart).
- Chat screen has a GPT-style wrapper UI and Supabase REST integration.
- Settings includes profile card, premium status, and theme switcher (light/dark/system).
- Theme preference context added.
- Supabase Edge Function placeholder created (static reply) + SQL for messages table.

## Current Tab Order

- Home (index)
- Chat
- Calendar
- Settings

## Screens

- `app/(tabs)/index.tsx`: Main Eva Health home UI per your design.
- `app/(tabs)/chat.tsx`: Chat UI; loads messages, inserts messages, calls Edge Function.
- `app/(tabs)/calendar.tsx`: Placeholder screen.
- `app/(tabs)/settings.tsx`: Profile + premium + theme toggle.

## Theme System

- `context/theme-context.tsx`: stores theme preference (system/light/dark).
- `hooks/use-color-scheme.ts` and `hooks/use-color-scheme.web.ts`: use the theme context.
- `app/_layout.tsx`: wraps the app with AppThemeProvider + ThemeProvider.

## Supabase Integration (REST)

- `lib/supabase.ts`: REST endpoint helpers using
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `lib/user-service.ts`: fetches user profile from `rest/v1/users`.
- `lib/chat-service.ts`: CRUD for `rest/v1/messages` + calls `/functions/v1/eva-chat`.

## Supabase Edge Function

- `supabase/functions/eva-chat/index.ts`: placeholder reply + inserts assistant message.
- `supabase/functions/eva-chat/README.md`: function notes.

## Database

- `supabase/messages.sql`: creates `messages` table + indexes + permissive RLS policies.

## Known Issues/Notes

- No Supabase JS client used (network blocked for npm install). All calls use REST `fetch`.
- `current-user-id` is still a placeholder in `app/(tabs)/chat.tsx`.
- If the emulator shows the default Expo screen, restart Metro and ensure you’re on the `(tabs)` route.

## Files Added/Updated

- Added: `app/(tabs)/calendar.tsx`, `app/(tabs)/settings.tsx`, `lib/supabase.ts`, `lib/user-service.ts`, `lib/chat-service.ts`, `context/theme-context.tsx`, `supabase/messages.sql`, `supabase/functions/eva-chat/index.ts`, `supabase/functions/eva-chat/README.md`, `NOTES.md`
- Updated: `app/(tabs)/index.tsx`, `app/(tabs)/chat.tsx`, `app/(tabs)/_layout.tsx`, `app/_layout.tsx`, `hooks/use-color-scheme.ts`, `hooks/use-color-scheme.web.ts`, `package.json`
- Removed: `app/(tabs)/explore.tsx`, `lib/supabase-client.ts`

## Environment Variables Needed

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## Next Steps (if needed)

- Add Supabase Auth and replace `current-user-id`.
- Replace Edge Function reply with an LLM call.
- Apply a real dark theme palette if desired.
