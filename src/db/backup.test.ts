import { parseBackup } from './backup-file';

describe('backup file', () => {
  it('accepts a complete file and rejects anything else', () => {
    const tables = {
      profile: [{ id: 1, sex: 'male' }],
      meals: [],
      entries: [],
      custom_foods: [],
      favourites: [],
      recents: [],
      day_flag: [],
      setting: [],
      custom_exercises: [],
      routines: [],
      routine_exercises: [],
      workouts: [],
      workout_exercises: [],
      workout_sets: [],
    };
    expect(parseBackup({ kind: 'uno-rep-backup', version: 1, tables })?.version).toBe(1);
    expect(parseBackup({ kind: 'uno-rep-backup', version: 1, tables: { ...tables, profile: [] } })).toBeNull();
    expect(parseBackup({ kind: 'other', version: 1, tables })).toBeNull();
  });
});