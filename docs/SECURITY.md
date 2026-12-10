# Security

- Row level security is enabled on every table in `supabase/migrations/20261210140000_init.sql`.
- Athletes read and write their own training, nutrition, body, and recovery rows.
- Posts are hidden from other people when `hidden` is true, except for the author and an admin.
- Reports and the audit log are admin-readable.
- Trainer rows are visible to that trainer, the client, and admins.
- `ai_settings` is admin-only. Model API keys are function secrets: `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `AI_COMPAT_API_KEY`, `AI_COMPAT_BASE_URL`. The default model is `gemini-3.5-flash-lite`.
- `handle_new_user` and `audit_ai_settings` are not executable by `anon` or `authenticated`. `is_admin`, `is_trainer`, and `current_role_name` stay executable by `authenticated` because row level security calls them, and each sets `search_path`.
- `citext` lives in the `extensions` schema.
- `consume_rate_limit` is executable by `service_role` only. `ai-coach` and `sign-in-username` call it.
- Turn on leaked-password protection in the dashboard. The steps are in `docs/RUNBOOK.md`.
- Username sign-in is `sign-in-username`. It does not return the email address.
- Account deletion uses the Auth admin API inside `account-deletion` after the caller’s JWT is checked.
- A free Apple ID cannot sign HealthKit, push, Sign in with Apple, in-app purchase, or App Groups. Those entitlements are not in the app.
- Purchases stay off until remote config sets `purchasesEnabled` to true. The checkout URL is display-only until then.
- This is not a legal GDPR opinion. Export and deletion are implemented. A review of retention and notices is still outstanding.
