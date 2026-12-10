import { insertEntry, userDatabase } from './user';

export type TemplateItem = {
  name: string;
  grams: number | null;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  mealId: number | null;
};

export type MealTemplate = { id: number; name: string; mealId: number | null; items: TemplateItem[] };
export type MealPhoto = { id: number; date: string; mealId: number | null; path: string; note: string | null; estimateJson: string | null };

const WATER_KEY = 'water_target_ml';

export async function waterTotal(date: string): Promise<number> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ ml: number | null }>('SELECT SUM(ml) AS ml FROM water_logs WHERE date = ?', date);
  return row?.ml ?? 0;
}

export async function addWater(date: string, ml: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('INSERT INTO water_logs (date, ml, created_at) VALUES (?, ?, ?)', date, Math.round(ml), Date.now());
}

export async function waterTarget(): Promise<number> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM setting WHERE key = ?', WATER_KEY);
  const parsed = Number(row?.value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 2500;
}

export async function setWaterTarget(ml: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    WATER_KEY,
    String(Math.round(ml)),
  );
}

export async function saveTemplate(name: string, mealId: number | null, items: TemplateItem[]): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO meal_templates (name, meal_id, items_json, created_at) VALUES (?, ?, ?, ?)',
    name.trim() || 'Meal',
    mealId,
    JSON.stringify(items),
    Date.now(),
  );
}

export async function listTemplates(): Promise<MealTemplate[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ id: number; name: string; meal_id: number | null; items_json: string }>(
    'SELECT id, name, meal_id, items_json FROM meal_templates ORDER BY created_at DESC',
  );
  return rows.map((row) => ({ id: row.id, name: row.name, mealId: row.meal_id, items: parseItems(row.items_json) }));
}

export async function deleteTemplate(id: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('DELETE FROM meal_templates WHERE id = ?', id);
}

export async function applyTemplate(template: MealTemplate, date: string, mealId: number): Promise<void> {
  for (const item of template.items) {
    await insertEntry({
      date,
      mealId,
      source: 'quick',
      foodRef: null,
      name: item.name,
      brand: null,
      grams: item.grams,
      amountLabel: item.grams ? `${item.grams} g` : null,
      values: { kcal: item.kcal, protein_g: item.proteinG, carbs_g: item.carbsG, fat_g: item.fatG },
    });
  }
}

export async function addMealPhoto(date: string, mealId: number | null, path: string, note: string | null, estimateJson: string | null): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO meal_photos (date, meal_id, path, note, estimate_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    date,
    mealId,
    path,
    note,
    estimateJson,
    Date.now(),
  );
}

export async function listMealPhotos(date: string): Promise<MealPhoto[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ id: number; date: string; meal_id: number | null; path: string; note: string | null; estimate_json: string | null }>(
    'SELECT id, date, meal_id, path, note, estimate_json FROM meal_photos WHERE date = ? ORDER BY created_at DESC',
    date,
  );
  return rows.map((row) => ({ id: row.id, date: row.date, mealId: row.meal_id, path: row.path, note: row.note, estimateJson: row.estimate_json }));
}

function parseItems(json: string): TemplateItem[] {
  try {
    const value = JSON.parse(json) as unknown;
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const row = item as Record<string, unknown>;
      return [{
        name: typeof row.name === 'string' ? row.name : 'Food',
        grams: typeof row.grams === 'number' ? row.grams : null,
        kcal: typeof row.kcal === 'number' ? row.kcal : 0,
        proteinG: typeof row.proteinG === 'number' ? row.proteinG : 0,
        carbsG: typeof row.carbsG === 'number' ? row.carbsG : 0,
        fatG: typeof row.fatG === 'number' ? row.fatG : 0,
        mealId: typeof row.mealId === 'number' ? row.mealId : null,
      }];
    });
  } catch {
    return [];
  }
}
