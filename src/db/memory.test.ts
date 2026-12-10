import { seedDemo } from './demo-seed';
import { todayISO } from '../features/dates';
import { MemoryDatabase } from './memory';
import { migrationSql, USER_SCHEMA_VERSION, versionsToApply } from './user-migrate';

describe('memory database', () => {
  it('stores rows and filters them', async () => {
    const db = new MemoryDatabase();
    await db.execAsync('CREATE TABLE IF NOT EXISTS entries (id INTEGER)');
    await db.runAsync('INSERT INTO entries (date, name, kcal) VALUES (?, ?, ?)', '2026-12-10', 'Oats', 300);
    await db.runAsync('INSERT INTO entries (date, name, kcal) VALUES (?, ?, ?)', '2026-12-09', 'Rice', 400);
    const today = await db.getAllAsync<{ name: string }>('SELECT name FROM entries WHERE date = ? ORDER BY name', '2026-12-10');
    expect(today.map((row) => row.name)).toEqual(['Oats']);
    const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM entries');
    expect(count?.n).toBe(2);
  });

  it('seeds a week that includes today', async () => {
    const db = new MemoryDatabase();
    for (const version of versionsToApply(0, USER_SCHEMA_VERSION)) await db.execAsync(migrationSql(version));
    await db.execAsync(`INSERT INTO meals (name_key, custom_name, sort_order) VALUES ('breakfast', NULL, 0)`);
    await seedDemo(db);
    const today = await db.getAllAsync<{ name: string }>('SELECT name FROM entries WHERE date = ?', todayISO());
    expect(today.length).toBeGreaterThan(0);
  });
});