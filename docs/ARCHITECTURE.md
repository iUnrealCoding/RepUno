# Architecture

UnoRep on iPhone is an Expo app. The diary, training, body, and recovery rows live in `repuno-user.sqlite`. JavaScript migrations in `src/db/user-migrate.ts` advance that file.

Supabase is the optional account backend. `src/features/supabase/public.ts` holds the public URL and publishable key. The service-role key and the model keys never ship in the app.

When an athlete signs in, Profile → Account can upload the local backup JSON to `user_snapshots` or replace the phone from that snapshot after a confirm. Guest mode never calls Supabase.

Community, trainer assignment, subscriptions, and the coach transcript are server tables. The coach request is `supabase/functions/ai-coach`. It reads `ai_settings` with the service role, then calls Gemini, OpenAI, Anthropic, or an OpenAI-compatible base URL. The default Gemini model is `gemini-3.5-flash-lite`. Meal photos send an image only to Gemini. The Admin screen edits provider, model, the compatible base URL, and exercise demo URLs. It never edits a key.

Water, meal templates, meal photos, exercise demo URLs, and Apple Health samples are rows in the same SQLite file and travel with the backup snapshot.

Runtime version stays `1` until a native module or entitlement changes. This set of changes does not.
