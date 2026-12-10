import { readFileSync } from 'node:fs';

describe('Supabase RLS', () => {
  const sql = ['20261210140000_init.sql', '20261210160000_security.sql']
    .map((name) => readFileSync(`supabase/migrations/${name}`, 'utf8'))
    .join('\n');
  const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((match) => match[1]);

  it('enables row level security on every table', () => {
    expect(tables.length).toBeGreaterThan(20);
    expect(sql).toContain('revoke all on function public.handle_new_user()');
    expect(sql).toContain('gemini-3.5-flash-lite');
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
  });
});
