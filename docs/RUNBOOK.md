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

Optional fallbacks if `ai_settings` is empty: `AI_PROVIDER` (`gemini` by default) and `AI_MODEL`.

After deploy, sign in on the phone, open Profile → Admin with an `admin` role, and set the provider and model. Promote a user with SQL:

```
update public.profiles set role = 'admin' where username = 'yourname';
```

## Purchases

Leave `purchasesEnabled` false in `remote/config.json`. The Plans screen says Coming soon. Set `checkoutUrl` there when a checkout page exists. There is no Stripe code in this repo.

## What a failed coach call means

`missing_key` means the selected provider’s secret is not set. `unauthorized` means the phone has no session. `gemini_400` and similar are the upstream status with the key redacted.
