import { readFileSync } from 'node:fs';

describe('Supabase RLS', () => {
  const sql = readFileSync('supabase/migrations/20261210140000_init.sql', 'utf8');
  const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((match) => match[1]);

  it('enables row level security on every table', () => {
    expect(tables.length).toBeGreaterThan(20);
    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security`);
    }
  });
});
