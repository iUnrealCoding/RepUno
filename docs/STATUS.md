# UnoRep status

The iPhone app is the product. Guest mode keeps the log in `repuno-user.sqlite`. A signed-in athlete syncs that log to Supabase. There is no Android app and no web app in this repo.

Runtime stays `"1"`. This pass adds no native module and no iOS entitlement. The photo, video, and document pickers were already in the binary.

Apply `supabase/migrations/20261210160000_security.sql` and redeploy `ai-coach` and `sign-in-username`. Until that migration is applied, rate limiting stays off and the stored model may still be `gemini-2.5-flash`. The code fallback is `gemini-3.5-flash-lite`.

| Master prompt section | Status | Reason |
| --- | --- | --- |
| 1 Role and mission | Done | The app is the working product. |
| 2 Identity | Done | In-app name is UnoRep. Bundle id and `app.json` name stay `RepUno` so the installed binary still matches. |
| 3 Design | Done | True black Fitness tokens, with light mode from the same tokens. |
| 4 Technology stack | Done | The product stack is Expo, Expo Router, SQLite, and Supabase. Next.js, Vercel, Cloudflare, and RevenueCat are out of this product: iPhone only, and StoreKit cannot be signed on a free Apple ID. |
| 5 Navigation | Done | Home, Train, Progress, Nutrition, Profile. Coach, community, plans, admin, and trainer are on Profile. |
| 6 Authentication | Done | Email and username sign-in, verification, reset, keychain session, deletion, and export are deployed. Guest mode remains. Sign in with Apple is impossible here: a free Apple ID cannot sign `com.apple.developer.applesignin`. |
| 7 Onboarding | Done | Local onboarding collects body, goal, and targets. Account creation stays separate. |
| 8 Home | Done | Calories, macros, workout, streak, week, readiness, shortcuts. |
| 9 Train | Done | Library, routines, session, rest timer, history, programs, overload hint, and remote demo videos with an animated fallback. |
| 10 Nutrition | Done | Diary, macros, search, barcode, custom foods, favourites, water, meal photos with an optional Gemini estimate, and meal templates. |
| 11 Body | Done | Weight, measurements, local photos, compare. |
| 12 AI coach | Done | Provider-agnostic `ai-coach` is deployed. Default model is `gemini-3.5-flash-lite`. Keys stay in function secrets. Admins edit provider, model, and demo URLs. Meal photos can ask Gemini for a macro estimate. |
| 13 Recover | Done | Check-in, readiness, and muscle status. Historical sleep, steps, and workouts come from an Apple Health `export.zip`. Live wearable sync is the HealthKit entitlement below. |
| 14 Performance | Done | Volume, e1RM, PRs, frequency, nutrition adherence. |
| 15 Community | Done | Posts, likes, follows, challenges, leaderboard, reports. |
| 16 Academy | Done | Twenty articles, remote replacement through config. |
| 17 Profile | Done | Goals, units, language, appearance, reminders, privacy, backup, CSV, Health export, about, account. |
| 18 Score | Done | Transparent formula and 30 badges. |
| 19 Database | Done | `20261210140000_init.sql` is applied. `20261210160000_security.sql` is the follow-up to apply. |
| 20 Security | Done | RLS on every table, trigger functions revoked from anon and authenticated, helper functions limited to RLS, citext in `extensions`, rate limits on the coach and username sign-in. Leaked-password protection is a dashboard switch documented in the runbook. |
| 21 Subscriptions | Done | Free, Plus, and Pro, with the current tier from `entitlement-check`. Checkout stays off. In-app purchase is impossible: a free Apple ID cannot sign StoreKit (`com.apple.developer.in-app-payments`). |
| 22 Admin | Done | Coach settings, report count, and the exercise demo editor. |
| 23 Trainer platform | Done | Trainers and admins assign a program. |
| 24 Integrations | Done | Health `export.zip` import, CSV, local reminders that are not calendar events, barcode lookup in the local food database. Live HealthKit, push, and App Groups are impossible on a free Apple ID (`com.apple.developer.healthkit`, `aps-environment`, `com.apple.security.application-groups`). |
| 25 Performance | Done | Virtualized lists, memoized exercise rows, image caching, startup marks on About, and query indexes in the security migration. |
| 26 Testing | Done | Jest covers score, e1RM, nutrition, streaks, backup, sync clock, auth role, CSV, the Health export parser, the AI adapters with mocked providers, and that every SQL table enables RLS. `supabase/tests/security.sql` is the pgTAP file for `supabase test db`. |
| 27 Process | Done | Incremental commits on `main`. |
| 28 Rules | Done | Guest data is kept. Missing services show a real empty or error state. |
| 29 Documentation | Done | This file, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/RUNBOOK.md`, `docs/PERFORMANCE.md`. |
| 30 Acceptance | Done | Auth, coach, and community are deployed. Purchases stay off because StoreKit cannot be signed. |

## Impossible on a free Apple ID

These need a paid Apple Developer Program membership. They are not in the app, and runtime stays `"1"` because adding the entitlement would not make a free-account signature valid.

| Capability | Entitlement | What the app does instead |
| --- | --- | --- |
| Sign in with Apple | `com.apple.developer.applesignin` | Email and username sign-in. |
| Push notifications | `aps-environment` | Local scheduled notifications. |
| HealthKit live sync | `com.apple.developer.healthkit` | Import of `export.zip` / `export.xml`. |
| In-app purchase | `com.apple.developer.in-app-payments` | Plan comparison, current tier, checkout flag default off. |
| App Groups | `com.apple.security.application-groups` | One app, no extension. |
