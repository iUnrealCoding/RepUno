# Runbook

## iPhone app

```
npm ci
npm test
npx tsc --noEmit
npx expo start
```

The public Supabase URL and publishable key are in `src/features/supabase/public.ts`. Override nothing secret in the client.

## Database and functions

The SQL and functions are in this repo. They are not applied by the iPhone build.

```
supabase link --project-ref sjxhglfcayuzdazsefzq
supabase db push
supabase functions deploy ai-coach entitlement-check account-deletion data-export sign-in-username
supabase secrets set GEMINI_API_KEY=... OPENAI_API_KEY=... ANTHROPIC_API_KEY=... AI_COMPAT_API_KEY=... AI_COMPAT_BASE_URL=https://example.com/v1
```

Apply the follow-up after the first migration is already on the project:

```
supabase db push
supabase functions deploy ai-coach sign-in-username
```

`20261210160000_security.sql` moves the default model to `gemini-3.5-flash-lite`, moves `citext` into `extensions`, revokes trigger-function execute from `anon` and `authenticated`, and adds rate limits. The coach allows 30 chats or 8 meal photos per user per hour. Username sign-in allows 8 attempts per name and 20 per IP each 15 minutes.

Optional fallbacks if `ai_settings` is empty: `AI_PROVIDER` (`gemini` by default) and `AI_MODEL` (otherwise `gemini-3.5-flash-lite`).

Turn on leaked-password protection in the Supabase dashboard: Authentication → Providers → Email → Password security, enable “Leaked password protection” (HaveIBeenPwned). That switch is account configuration, not a migration.

After deploy, sign in on the phone, open Profile → Admin with an `admin` role, and set the provider and model. Promote a user with SQL:

```
update public.profiles set role = 'admin' where username = 'yourname';
```

## Purchases

Leave `purchasesEnabled` false in `remote/config.json`. The Plans screen says Coming soon. Set `checkoutUrl` there when a checkout page exists. There is no Stripe code in this repo.

## What a failed coach call means

`missing_key` means the selected provider’s secret is not set. `unauthorized` means the phone has no session. `rate_limited` means the window in the runbook is full. `vision_requires_gemini` means a meal photo was sent while the admin model is not Gemini. `gemini_400` and similar are the upstream status with the key redacted.

Live HealthKit, push, Sign in with Apple, and StoreKit stay off. A free Apple ID cannot sign those entitlements. Health history is an `export.zip` import. Reminders are local notifications, not calendar events.
