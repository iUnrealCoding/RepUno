import { addWeight } from './body';
import { userDatabase } from './user';
import type { HealthSample } from '../features/health/parse-export';

export async function importHealthSamples(samples: HealthSample[]): Promise<{ stored: number; weights: number }> {
  const db = await userDatabase();
  let weights = 0;
  for (const sample of samples) {
    await db.runAsync(
      'INSERT INTO health_samples (id, kind, start_at, end_at, value, unit, source) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING',
      sample.id,
      sample.kind,
      sample.startAt,
      sample.endAt,
      sample.value,
      sample.unit,
      'apple-health-export',
    );
    if (sample.kind === 'weight' && sample.value != null) {
      const date = new Date(sample.startAt).toISOString().slice(0, 10);
      await addWeight(date, sample.value);
      weights += 1;
    }
  }
  return { stored: samples.length, weights };
}

export async function healthCounts(): Promise<Record<string, number>> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ kind: string; count: number }>('SELECT kind, COUNT(*) AS count FROM health_samples GROUP BY kind');
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.kind] = row.count;
  return counts;
}
