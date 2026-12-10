/**
 * User-log schema versions. Bump USER_SCHEMA_VERSION and add a migration when the
 * log schema changes. Those migrations ship in JavaScript, so they do not need a new IPA.
 * Version 1 is the schema this app already creates.
 */
export const USER_SCHEMA_VERSION = 7;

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
  2: `
CREATE TABLE IF NOT EXISTS custom_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  muscle_group TEXT NOT NULL,
  equipment TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS routines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS routine_exercises (
  routine_id INTEGER NOT NULL,
  exercise_key TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  routine_id INTEGER
);
CREATE TABLE IF NOT EXISTS workout_exercises (
  workout_id INTEGER NOT NULL,
  exercise_key TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workout_sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_id INTEGER NOT NULL,
  exercise_key TEXT NOT NULL,
  set_index INTEGER NOT NULL,
  weight_kg REAL,
  reps INTEGER,
  rpe REAL,
  warmup INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS workout_sets_exercise ON workout_sets(exercise_key, workout_id);
`,
  3: `
CREATE TABLE IF NOT EXISTS body_weight (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  kg REAL NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS measurements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  waist_cm REAL,
  chest_cm REAL,
  hips_cm REAL,
  arm_cm REAL,
  thigh_cm REAL,
  neck_cm REAL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS progress_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  path TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`,
  4: `
CREATE TABLE IF NOT EXISTS checkins (
  date TEXT PRIMARY KEY,
  sleep_hours REAL,
  sleep_quality INTEGER,
  stress INTEGER,
  energy INTEGER,
  soreness_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
`,
  5: `
CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY,
  unlocked_at INTEGER NOT NULL
);
`,
  6: `
CREATE TABLE IF NOT EXISTS reminders (
  id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL,
  hour INTEGER NOT NULL,
  minute INTEGER NOT NULL
);
`,
  7: `
CREATE TABLE IF NOT EXISTS water_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  ml INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS water_logs_date ON water_logs(date);
CREATE TABLE IF NOT EXISTS meal_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  meal_id INTEGER,
  items_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meal_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  meal_id INTEGER,
  path TEXT NOT NULL,
  note TEXT,
  estimate_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS exercise_media (
  exercise_id TEXT PRIMARY KEY,
  media_url TEXT,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS health_samples (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  start_at INTEGER NOT NULL,
  end_at INTEGER,
  value REAL,
  unit TEXT,
  source TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS health_samples_kind ON health_samples(kind, start_at);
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
