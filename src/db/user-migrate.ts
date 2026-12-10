/**
 * User-log schema versions. Bump USER_SCHEMA_VERSION and add a migration when the
 * log schema changes. Those migrations ship in JavaScript, so they do not need a new IPA.
 * Version 1 is the schema this app already creates.
 */
export const USER_SCHEMA_VERSION = 1;

const MIGRATIONS: Record<number, string> = {
  1: `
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
`,
};

export function versionsToApply(current: number, target: number): number[] {
  if (!Number.isInteger(current) || !Number.isInteger(target) || current >= target || current < 0) return [];
  const versions: number[] = [];
  for (let version = current + 1; version <= target; version += 1) versions.push(version);
  return versions;
}

export function migrationSql(version: number): string {
  const sql = MIGRATIONS[version];
  if (!sql) throw new Error(`Missing user database migration ${version}`);
  return sql;
}
