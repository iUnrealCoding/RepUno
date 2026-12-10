import { catalogById } from '../features/train/catalog';
import { userDatabase } from './user';

export type StoredCheckIn = {
  date: string;
  sleepHours: number;
  sleepQuality: number;
  stress: number;
  energy: number;
  soreness: Record<string, number>;
};

export async function listCheckIns(limit = 14): Promise<StoredCheckIn[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    date: string;
    sleep_hours: number | null;
    sleep_quality: number | null;
    stress: number | null;
    energy: number | null;
    soreness_json: string;
  }>('SELECT * FROM checkins ORDER BY date DESC LIMIT 14');
  return rows.map((row) => ({
    date: row.date,
    sleepHours: row.sleep_hours ?? 0,
    sleepQuality: row.sleep_quality ?? 3,
    stress: row.stress ?? 3,
    energy: row.energy ?? 3,
    soreness: JSON.parse(row.soreness_json || '{}') as Record<string, number>,
  })).reverse().slice(-limit);
}

export async function countCheckIns(): Promise<number> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM checkins');
  return row?.n ?? 0;
}

export async function getCheckIn(date: string): Promise<StoredCheckIn | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{
    date: string;
    sleep_hours: number | null;
    sleep_quality: number | null;
    stress: number | null;
    energy: number | null;
    soreness_json: string;
  }>('SELECT * FROM checkins WHERE date = ?', date);
  if (!row) return null;
  return {
    date: row.date,
    sleepHours: row.sleep_hours ?? 0,
    sleepQuality: row.sleep_quality ?? 3,
    stress: row.stress ?? 3,
    energy: row.energy ?? 3,
    soreness: JSON.parse(row.soreness_json || '{}') as Record<string, number>,
  };
}

export async function saveCheckIn(input: StoredCheckIn): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    `INSERT INTO checkins (date, sleep_hours, sleep_quality, stress, energy, soreness_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET
       sleep_hours = excluded.sleep_hours,
       sleep_quality = excluded.sleep_quality,
       stress = excluded.stress,
       energy = excluded.energy,
       soreness_json = excluded.soreness_json`,
    input.date,
    input.sleepHours,
    input.sleepQuality,
    input.stress,
    input.energy,
    JSON.stringify(input.soreness),
    Date.now(),
  );
}

export async function lastTrainedByMuscle(): Promise<Record<string, string>> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ exercise_key: string; finished_at: number }>(
    `SELECT s.exercise_key AS exercise_key, MAX(w.finished_at) AS finished_at
     FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
     WHERE w.finished_at IS NOT NULL AND s.warmup = 0
     GROUP BY s.exercise_key`,
  );
  const latest: Record<string, string> = {};
  for (const row of rows) {
    const muscle = catalogById(row.exercise_key)?.muscle;
    if (!muscle) continue;
    const date = new Date(row.finished_at);
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    if (!latest[muscle] || iso > latest[muscle]) latest[muscle] = iso;
  }
  return latest;
}
