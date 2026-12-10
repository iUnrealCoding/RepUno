export const BACKUP_KIND = 'uno-rep-backup';

export const TABLES = [
  'profile',
  'meals',
  'entries',
  'custom_foods',
  'favourites',
  'recents',
  'day_flag',
  'setting',
  'custom_exercises',
  'routines',
  'routine_exercises',
  'workouts',
  'workout_exercises',
  'workout_sets',
  'body_weight',
  'measurements',
  'progress_photos',
  'checkins',
  'achievements',
  'reminders',
  'water_logs',
  'meal_templates',
  'meal_photos',
  'exercise_media',
  'health_samples',
] as const;

export type BackupFile = {
  kind: typeof BACKUP_KIND;
  version: 1;
  exportedAt: string;
  tables: Record<(typeof TABLES)[number], Record<string, unknown>[]>;
};

export function parseBackup(value: unknown): BackupFile | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as { kind?: unknown; version?: unknown; tables?: unknown };
  if (record.kind !== BACKUP_KIND || record.version !== 1 || !record.tables || typeof record.tables !== 'object') return null;
  const tables = { ...(record.tables as Record<string, unknown>) };
  for (const name of TABLES) {
    if (tables[name] == null) tables[name] = [];
    else if (!Array.isArray(tables[name])) return null;
  }
  const profile = tables.profile as unknown[];
  if (profile.length !== 1 || !profile[0] || typeof profile[0] !== 'object') return null;
  return { ...(value as BackupFile), tables: tables as BackupFile['tables'] };
}
