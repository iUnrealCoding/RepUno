begin;
select plan(8);

select ok(
  (select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'rate_limits'),
  'rate_limits has row level security'
);

select ok(
  (select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'exercise_media'),
  'exercise_media has row level security'
);

select ok(
  not has_function_privilege('anon', 'public.handle_new_user()', 'execute'),
  'anon cannot execute handle_new_user'
);

select ok(
  not has_function_privilege('authenticated', 'public.audit_ai_settings()', 'execute'),
  'authenticated cannot execute audit_ai_settings'
);

select ok(
  has_function_privilege('authenticated', 'public.is_admin()', 'execute'),
  'authenticated can execute is_admin for RLS'
);

select ok(
  not has_function_privilege('anon', 'public.consume_rate_limit(text, integer, integer)', 'execute'),
  'anon cannot consume rate limits'
);

select is(
  (select n.nspname from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'citext'),
  'extensions',
  'citext lives in the extensions schema'
);

select is(
  (select column_default from information_schema.columns where table_schema = 'public' and table_name = 'ai_settings' and column_name = 'model'),
  '''gemini-3.5-flash-lite''::text',
  'the coach model default is gemini-3.5-flash-lite'
);

select * from finish();
rollback;
