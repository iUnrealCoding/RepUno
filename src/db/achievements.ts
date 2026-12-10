import { userDatabase } from './user';

export async function unlockedBadges(): Promise<string[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ id: string }>('SELECT id FROM achievements');
  return rows.map((row) => row.id);
}

export async function unlockBadges(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await userDatabase();
  for (const id of ids) {
    await db.runAsync('INSERT OR IGNORE INTO achievements (id, unlocked_at) VALUES (?, ?)', id, Date.now());
  }
}
