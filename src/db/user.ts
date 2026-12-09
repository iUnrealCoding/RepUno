import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { USER_DATABASE } from './names';

import type { Entry, FoodSource, Meal, Profile } from './types';
import { parseNutrients, stringifyNutrients } from './types';

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  sex TEXT NOT NULL,
  age INTEGER NOT NULL,
  height_cm REAL NOT NULL,
  weight_kg REAL NOT NULL,
  activity TEXT NOT NULL,
  goal TEXT NOT NULL,
  kcal_target INTEGER NOT NULL,
  protein_g REAL NOT NULL,
  fat_g REAL NOT NULL,
  carbs_g REAL NOT NULL,
  unit_mass TEXT NOT NULL,
  unit_energy TEXT NOT NULL,
  language TEXT NOT NULL,
  onboarded INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_key TEXT,
  custom_name TEXT,
  sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  meal_id INTEGER NOT NULL,
  source TEXT NOT NULL,
  food_ref TEXT,
  name TEXT NOT NULL,
  brand TEXT,
  grams REAL,
  amount_label TEXT,
  nutrients_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS entries_date ON entries(date);
CREATE TABLE IF NOT EXISTS custom_foods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  brand TEXT,
  barcode TEXT,
  serving_g REAL,
  nutrients_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS favourites (
  source TEXT NOT NULL,
  food_ref TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT,
  kcal_per_100 REAL,
  PRIMARY KEY (source, food_ref)
);
CREATE TABLE IF NOT EXISTS recents (
  source TEXT NOT NULL,
  food_ref TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT,
  kcal_per_100 REAL,
  used_at INTEGER NOT NULL,
  PRIMARY KEY (source, food_ref)
);
CREATE TABLE IF NOT EXISTS day_flag (
  date TEXT PRIMARY KEY,
  celebrated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS setting (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

let opening: Promise<SQLiteDatabase> | null = null;

export function userDatabase(): Promise<SQLiteDatabase> {
  opening ??= openUser();
  return opening;
}

async function openUser(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(USER_DATABASE);
  await db.execAsync(SCHEMA);
  const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM meals');
  if ((count?.n ?? 0) === 0) {
    await db.execAsync(`
      INSERT INTO meals (name_key, custom_name, sort_order) VALUES
        ('breakfast', NULL, 0),
        ('lunch', NULL, 1),
        ('dinner', NULL, 2),
        ('snacks', NULL, 3);
    `);
  }
  return db;
}

type ProfileRow = {
  sex: Profile['sex'];
  age: number;
  height_cm: number;
  weight_kg: number;
  activity: Profile['activity'];
  goal: Profile['goal'];
  kcal_target: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  unit_mass: Profile['unitMass'];
  unit_energy: Profile['unitEnergy'];
  language: Profile['language'];
  onboarded: number;
};

export async function getProfile(): Promise<Profile | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<ProfileRow>('SELECT * FROM profile WHERE id = 1');
  if (!row) return null;
  return {
    sex: row.sex,
    age: row.age,
    heightCm: row.height_cm,
    weightKg: row.weight_kg,
    activity: row.activity,
    goal: row.goal,
    kcalTarget: row.kcal_target,
    proteinG: row.protein_g,
    fatG: row.fat_g,
    carbsG: row.carbs_g,
    unitMass: row.unit_mass,
    unitEnergy: row.unit_energy,
    language: row.language,
    onboarded: row.onboarded === 1,
  };
}

export async function saveProfile(profile: Profile): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    `INSERT INTO profile (
      id, sex, age, height_cm, weight_kg, activity, goal, kcal_target, protein_g, fat_g, carbs_g,
      unit_mass, unit_energy, language, onboarded
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      sex = excluded.sex, age = excluded.age, height_cm = excluded.height_cm, weight_kg = excluded.weight_kg,
      activity = excluded.activity, goal = excluded.goal, kcal_target = excluded.kcal_target,
      protein_g = excluded.protein_g, fat_g = excluded.fat_g, carbs_g = excluded.carbs_g,
      unit_mass = excluded.unit_mass, unit_energy = excluded.unit_energy, language = excluded.language,
      onboarded = excluded.onboarded`,
    profile.sex,
    profile.age,
    profile.heightCm,
    profile.weightKg,
    profile.activity,
    profile.goal,
    profile.kcalTarget,
    profile.proteinG,
    profile.fatG,
    profile.carbsG,
    profile.unitMass,
    profile.unitEnergy,
    profile.language,
    profile.onboarded ? 1 : 0,
  );
}

export async function listMeals(): Promise<Meal[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name_key: string | null;
    custom_name: string | null;
    sort_order: number;
  }>('SELECT id, name_key, custom_name, sort_order FROM meals ORDER BY sort_order, id');
  return rows.map((row) => ({
    id: row.id,
    nameKey: row.name_key,
    customName: row.custom_name,
    sortOrder: row.sort_order,
  }));
}

export async function renameMeal(id: number, customName: string): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('UPDATE meals SET custom_name = ? WHERE id = ?', customName.trim(), id);
}

export async function addMeal(customName: string): Promise<void> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM meals');
  await db.runAsync('INSERT INTO meals (name_key, custom_name, sort_order) VALUES (NULL, ?, ?)', customName.trim(), row?.n ?? 0);
}

export async function deleteMeal(id: number): Promise<boolean> {
  const db = await userDatabase();
  const used = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM entries WHERE meal_id = ?', id);
  if ((used?.n ?? 0) > 0) return false;
  await db.runAsync('DELETE FROM meals WHERE id = ?', id);
  return true;
}

type EntryRow = {
  id: number;
  date: string;
  meal_id: number;
  source: FoodSource;
  food_ref: string | null;
  name: string;
  brand: string | null;
  grams: number | null;
  amount_label: string | null;
  nutrients_json: string;
};

function entryFromRow(row: EntryRow): Entry {
  return {
    id: row.id,
    date: row.date,
    mealId: row.meal_id,
    source: row.source,
    foodRef: row.food_ref,
    name: row.name,
    brand: row.brand,
    grams: row.grams,
    amountLabel: row.amount_label,
    values: parseNutrients(row.nutrients_json),
  };
}

export async function listEntries(date: string): Promise<Entry[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<EntryRow>(
    'SELECT * FROM entries WHERE date = ? ORDER BY created_at, id',
    date,
  );
  return rows.map(entryFromRow);
}

export async function getEntry(id: number): Promise<Entry | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<EntryRow>('SELECT * FROM entries WHERE id = ?', id);
  return row ? entryFromRow(row) : null;
}

export type EntryDraft = Omit<Entry, 'id'>;

export async function insertEntry(draft: EntryDraft): Promise<number> {
  const db = await userDatabase();
  const result = await db.runAsync(
    `INSERT INTO entries (date, meal_id, source, food_ref, name, brand, grams, amount_label, nutrients_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    draft.date,
    draft.mealId,
    draft.source,
    draft.foodRef,
    draft.name,
    draft.brand,
    draft.grams,
    draft.amountLabel,
    stringifyNutrients(draft.values),
    Date.now(),
  );
  return result.lastInsertRowId;
}

export async function updateEntry(id: number, draft: EntryDraft): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    `UPDATE entries SET date = ?, meal_id = ?, source = ?, food_ref = ?, name = ?, brand = ?, grams = ?,
      amount_label = ?, nutrients_json = ? WHERE id = ?`,
    draft.date,
    draft.mealId,
    draft.source,
    draft.foodRef,
    draft.name,
    draft.brand,
    draft.grams,
    draft.amountLabel,
    stringifyNutrients(draft.values),
    id,
  );
}

export async function deleteEntry(id: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('DELETE FROM entries WHERE id = ?', id);
}

export type SavedFood = {
  source: string;
  foodRef: string;
  name: string;
  brand: string | null;
  kcalPer100: number | null;
};

export async function listFavourites(): Promise<SavedFood[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    source: string;
    food_ref: string;
    name: string;
    brand: string | null;
    kcal_per_100: number | null;
  }>('SELECT * FROM favourites ORDER BY name');
  return rows.map(savedFromRow);
}

export async function isFavourite(source: string, foodRef: string): Promise<boolean> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM favourites WHERE source = ? AND food_ref = ?',
    source,
    foodRef,
  );
  return (row?.n ?? 0) > 0;
}

export async function setFavourite(food: SavedFood, on: boolean): Promise<void> {
  const db = await userDatabase();
  if (!on) {
    await db.runAsync('DELETE FROM favourites WHERE source = ? AND food_ref = ?', food.source, food.foodRef);
    return;
  }
  await db.runAsync(
    `INSERT INTO favourites (source, food_ref, name, brand, kcal_per_100) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(source, food_ref) DO UPDATE SET name = excluded.name, brand = excluded.brand, kcal_per_100 = excluded.kcal_per_100`,
    food.source,
    food.foodRef,
    food.name,
    food.brand,
    food.kcalPer100,
  );
}

export async function listRecents(): Promise<SavedFood[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    source: string;
    food_ref: string;
    name: string;
    brand: string | null;
    kcal_per_100: number | null;
  }>('SELECT * FROM recents ORDER BY used_at DESC LIMIT 12');
  return rows.map(savedFromRow);
}

export async function touchRecent(food: SavedFood): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    `INSERT INTO recents (source, food_ref, name, brand, kcal_per_100, used_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(source, food_ref) DO UPDATE SET name = excluded.name, brand = excluded.brand,
       kcal_per_100 = excluded.kcal_per_100, used_at = excluded.used_at`,
    food.source,
    food.foodRef,
    food.name,
    food.brand,
    food.kcalPer100,
    Date.now(),
  );
}

function savedFromRow(row: {
  source: string;
  food_ref: string;
  name: string;
  brand: string | null;
  kcal_per_100: number | null;
}): SavedFood {
  return {
    source: row.source,
    foodRef: row.food_ref,
    name: row.name,
    brand: row.brand,
    kcalPer100: row.kcal_per_100,
  };
}

export type CustomFood = {
  id: number;
  name: string;
  brand: string | null;
  barcode: string | null;
  servingG: number | null;
  per100: ReturnType<typeof parseNutrients>;
};

export async function insertCustomFood(food: Omit<CustomFood, 'id'>): Promise<number> {
  const db = await userDatabase();
  const result = await db.runAsync(
    `INSERT INTO custom_foods (name, brand, barcode, serving_g, nutrients_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    food.name.trim(),
    food.brand,
    food.barcode,
    food.servingG,
    stringifyNutrients(food.per100),
    Date.now(),
  );
  return result.lastInsertRowId;
}

export async function listCustomFoods(): Promise<CustomFood[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    brand: string | null;
    barcode: string | null;
    serving_g: number | null;
    nutrients_json: string;
  }>('SELECT * FROM custom_foods ORDER BY name');
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    brand: row.brand,
    barcode: row.barcode,
    servingG: row.serving_g,
    per100: parseNutrients(row.nutrients_json),
  }));
}

export async function findCustomByBarcode(code: string): Promise<CustomFood | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    name: string;
    brand: string | null;
    barcode: string | null;
    serving_g: number | null;
    nutrients_json: string;
  }>('SELECT * FROM custom_foods WHERE barcode = ?', code);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    barcode: row.barcode,
    servingG: row.serving_g,
    per100: parseNutrients(row.nutrients_json),
  };
}

export async function getSetting(key: string): Promise<string | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM setting WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function isCelebrated(date: string): Promise<boolean> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{ celebrated: number }>('SELECT celebrated FROM day_flag WHERE date = ?', date);
  return row?.celebrated === 1;
}

export async function markCelebrated(date: string): Promise<void> {
  const db = await userDatabase();
  await db.runAsync(
    'INSERT INTO day_flag (date, celebrated) VALUES (?, 1) ON CONFLICT(date) DO UPDATE SET celebrated = 1',
    date,
  );
}
