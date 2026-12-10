# UnoRep status

The iPhone app is the product. Guest mode keeps the log in `repuno-user.sqlite`. A signed-in athlete can sync that log to Supabase. There is no Android app and no web app in this repo.

Runtime stays `"1"` because this work adds no native module and no iOS entitlement. A new IPA is not required for these JavaScript changes. Apply `supabase/migrations` and deploy `supabase/functions` before account, community, trainer, admin, and coach calls will succeed.

| Master prompt section | Status | Reason |
| --- | --- | --- |
| 1 Role and mission | Done | The app is the working product, not a mock. |
| 2 Identity | Done | In-app name is UnoRep. Bundle id and `app.json` name stay `RepUno` so the installed binary still matches. |
| 3 Design | Done | True black Fitness tokens, light mode from the same tokens. The prompt's green palette is not used. |
| 4 Technology stack | Partial | Expo, TypeScript, Expo Router, Supabase client. Next.js, Vercel, Cloudflare, and RevenueCat are not in this repo. |
| 5 Navigation | Done | Home, Train, Progress, Nutrition, Profile. Coach, community, plans, admin, and trainer are reached from Profile. |
| 6 Authentication | Done in app, needs deploy | Email and username sign-in, verification email, reset, session in the keychain, deletion and export functions. Guest mode remains. Sign in with Apple is not entitled on a free Apple ID, so it is not included. |
| 7 Onboarding | Done | Local onboarding already collects body, goal, and targets. Account creation is separate so a guest can finish setup. |
| 8 Home | Done | Calories, macros, workout, streak, week, readiness, shortcuts. No invented numbers. |
| 9 Train | Done | Library, builder via routines, active session, rest timer, summary, history, programs, overload hint. Video demos are not bundled. |
| 10 Nutrition | Done | Diary, macros, search, barcode, custom foods, favourites. Water targets and photo calorie estimates are not logged. |
| 11 Body | Done | Weight, measurements, local photos, compare. Photos are not uploaded unless the athlete syncs. |
| 12 AI coach | Done in app, needs deploy | `ai-coach` is provider-agnostic. Keys stay in function secrets. Admin edits provider and model in `ai_settings`. |
| 13 Recover | Done | Check-in, readiness, deload or rest suggestion, muscle status. No wearable import. |
| 14 Performance | Done | Volume, e1RM trends, PR timeline, frequency, nutrition adherence. |
| 15 Community | Done in app, needs deploy | Posts, likes, follows table, challenges, leaderboard, reports. Private data is not posted unless the athlete types it. |
| 16 Academy | Done | Twenty articles, remote replacement through config. |
| 17 Profile | Done | Goals, units, language, appearance, reminders, privacy, backup, about, account. |
| 18 Score | Done | Transparent formula and 30 badges. |
| 19 Database | Done as SQL | `supabase/migrations/20261210140000_init.sql`. Apply it from your machine. |
| 20 Security | Partial | RLS on every table. No service-role key in the app. A lawyer has not reviewed GDPR. |
| 21 Subscriptions | Scaffold, off | Free, Plus, and Pro comparison. Checkout URL comes from remote config and the purchase flag defaults off, so the screen says Coming soon. No StoreKit entitlement. |
| 22 Admin | Done in the iPhone app | Role `admin` sees the command center: coach settings, report count. |
| 23 Trainer platform | Done in the iPhone app | Role `trainer` or `admin` can assign a program. |
| 24 Integrations | Deferred | HealthKit cannot be signed by a free Apple ID. Push is not entitled. Barcode lookup is the local food database. |
| 25 Performance | Partial | Local queries are bounded. No load test against Supabase yet. |
| 26 Testing | Partial | Jest covers score, e1RM, nutrition helpers, streaks, backup shape, and that every SQL table enables RLS. No device E2E in this repo. |
| 27 Process | Done | Incremental commits on `main`. |
| 28 Rules | Done | Guest data is kept. Missing services show a real empty or error state. |
| 29 Documentation | Done | This file, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/RUNBOOK.md`. |
| 30 Acceptance | Not a store release | Auth, coach, and community need the SQL and functions deployed. Purchases stay off. |

## Apply the backend

From a machine that is logged into the Supabase project `sjxhglfcayuzdazsefzq`:

```
supabase db push
supabase functions deploy ai-coach entitlement-check account-deletion data-export sign-in-username
supabase secrets set GEMINI_API_KEY=... OPENAI_API_KEY=... ANTHROPIC_API_KEY=... AI_COMPAT_API_KEY=... AI_COMPAT_BASE_URL=...
```

`AI_PROVIDER` and `AI_MODEL` are optional fallbacks when `ai_settings` cannot be read. The default provider is Gemini and the default model is `gemini-2.5-flash`.
