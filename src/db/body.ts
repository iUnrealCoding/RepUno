import { userDatabase } from './user';

export type WeightPoint = { id: number; date: string; kg: number };
export type Measurement = {
  id: number;
  date: string;
  waistCm: number | null;
  chestCm: number | null;
  hipsCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  neckCm: number | null;
};
export type ProgressPhoto = { id: number; date: string; path: string };

export async function listWeights(): Promise<WeightPoint[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ id: number; date: string; kg: number }>(
    'SELECT id, date, kg FROM body_weight ORDER BY date ASC, id ASC',
  );
  return rows;
}

export async function addWeight(date: string, kg: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('INSERT INTO body_weight (date, kg, created_at) VALUES (?, ?, ?)', date, kg, Date.now());
}

export async function listMeasurements(): Promise<Measurement[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    date: string;
    waist_cm: number | null;
    chest_cm: number | null;
    hips_cm: number | null;
    arm_cm: number | null;
    thigh_cm: number | null;
    neck_cm: number | null;
  }>('SELECT * FROM measurements ORDER BY date DESC, id DESC');
  return rows.map((row) => ({
    id: row.id,
    date: row.date,
    waistCm: row.waist_cm,
    chestCm: row.chest_cm,
    hipsCm: row.hips_cm,
    armCm: row.arm_cm,
    thighCm: row.thigh_cm,
    neckCm: row.neck_cm,
  }));
}

export async function addMeasurement(input: Omit<Measurement, 'id'>): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO measurements (date, waist_cm, chest_cm, hips_cm, arm_cm, thigh_cm, neck_cm, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    input.date,
    input.waistCm,
    input.chestCm,
    input.hipsCm,
    input.armCm,
    input.thighCm,
    input.neckCm,
    Date.now(),
  );
}

export async function listPhotos(): Promise<ProgressPhoto[]> {
  const db = await userDatabase();
  return db.getAllAsync<ProgressPhoto>('SELECT id, date, path FROM progress_photos ORDER BY date DESC, id DESC');
}

export async function addPhoto(date: string, path: string): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('INSERT INTO progress_photos (date, path, created_at) VALUES (?, ?, ?)', date, path, Date.now());
}
