import { userDatabase } from './user';

export async function mediaUrl(exerciseId: string): Promise<string | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ media_url: string | null }>('SELECT media_url FROM exercise_media WHERE exercise_id = ?', exerciseId);
  return row?.media_url ?? null;
}

export async function saveMediaUrl(exerciseId: string, url: string): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO exercise_media (exercise_id, media_url, updated_at) VALUES (?, ?, ?) ON CONFLICT(exercise_id) DO UPDATE SET media_url = excluded.media_url, updated_at = excluded.updated_at',
    exerciseId,
    url,
    Date.now(),
  );
}
