import { todayISO, addDays } from '../features/dates';

import type { MemoryDatabase } from './memory';

export async function seedDemo(db: MemoryDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM profile');
  if ((existing?.n ?? 0) > 0) return;
  const today = todayISO();
  await db.runAsync(
    `INSERT INTO profile (id, sex, age, height_cm, weight_kg, activity, goal, kcal_target, protein_g, fat_g, carbs_g, unit_mass, unit_energy, language, onboarded)
     VALUES (1, 'female', 29, 168, 64, 'moderate', 'maintain', 2100, 128, 58, 240, 'kg', 'kcal', 'en', 1)`,
  );
  const meals = [
    ['Oats and whey', 80, 320, 28, 42, 8],
    ['Chicken rice bowl', 420, 640, 48, 70, 16],
    ['Yogurt and berries', 250, 210, 18, 24, 4],
  ] as const;
  for (let day = 6; day >= 0; day -= 1) {
    const date = addDays(today, -day);
    for (const [index, meal] of meals.entries()) {
      const factor = [0.45, 0.62, 0.5, 0.88, 0.7, 1, 0.8][6 - day] ?? 1;
      await db.runAsync(
        `INSERT INTO entries (date, meal_id, source, food_ref, name, brand, grams, amount_label, nutrients_json, created_at)
         VALUES (?, ?, 'quick', NULL, ?, NULL, ?, NULL, ?, ?)`,
        date,
        index + 1,
        meal[0],
        meal[1],
        JSON.stringify({
          kcal: Math.round(meal[2] * factor),
          protein_g: Math.round(meal[3] * factor),
          carbs_g: Math.round(meal[4] * factor),
          fat_g: Math.round(meal[5] * factor),
        }),
        Date.now() - day * 86400000 + index,
      );
    }
  }
  for (let day = 13; day >= 0; day -= 1) {
    const sleep = Math.round((6.1 + ((day * 5) % 7) * 0.28 + (day % 3) * 0.15) * 10) / 10;
    await db.runAsync(
      `INSERT INTO checkins (date, sleep_hours, sleep_quality, stress, energy, soreness_json, created_at) VALUES (?, ?, 4, 2, 4, ?, ?)`,
      addDays(today, -day),
      sleep,
      JSON.stringify({ chest: day % 3 === 0 ? 2 : 0, quads: day % 2 }),
      Date.now(),
    );
  }
  const started = Date.now() - 86400000;
  await db.runAsync('INSERT INTO workouts (id, name, started_at, finished_at, routine_id) VALUES (1, ?, ?, ?, NULL)', 'Push', started, started + 50 * 60000);
  await db.runAsync('INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (1, ?, 0)', 'bb-bench');
  await db.runAsync('INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (1, ?, 1)', 'bb-row');
  await db.runAsync(
    'INSERT INTO workout_sets (workout_id, exercise_key, set_index, weight_kg, reps, rpe, warmup) VALUES (1, ?, 1, 42.5, 8, 8, 0)',
    'bb-bench',
  );
  await db.runAsync(
    'INSERT INTO workout_sets (workout_id, exercise_key, set_index, weight_kg, reps, rpe, warmup) VALUES (1, ?, 1, 50, 8, 7, 0)',
    'bb-row',
  );
  await db.runAsync('INSERT INTO workouts (id, name, started_at, finished_at, routine_id) VALUES (2, ?, ?, NULL, NULL)', 'Pull', Date.now() - 20 * 60000);
  await db.runAsync('INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (2, ?, 0)', 'pull-up');
  await db.runAsync('INSERT INTO workout_sets (workout_id, exercise_key, set_index, weight_kg, reps, rpe, warmup) VALUES (2, ?, 1, 0, 6, 8, 0)', 'pull-up');
  for (let day = 48; day >= 0; day -= 1) {
    const noise = Math.sin(day * 1.3) * 0.55 + ((day * 13) % 5) * 0.08;
    await db.runAsync('INSERT INTO body_weight (date, kg, created_at) VALUES (?, ?, ?)', addDays(today, -day), Math.round((65.2 + day * 0.055 + noise) * 10) / 10, Date.now());
  }
  await db.runAsync('INSERT INTO routines (id, name, created_at) VALUES (1, ?, ?)', 'Upper A', Date.now());
  const older = Date.now() - 10 * 86400000;
  await db.runAsync('INSERT INTO workouts (id, name, started_at, finished_at, routine_id) VALUES (3, ?, ?, ?, NULL)', 'Push', older, older + 42 * 60000);
  await db.runAsync('INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (3, ?, 0)', 'bb-bench');
  await db.runAsync('INSERT INTO workout_sets (workout_id, exercise_key, set_index, weight_kg, reps, rpe, warmup) VALUES (3, ?, 1, 40, 8, 7, 0)', 'bb-bench');
  const legs = Date.now() - 4 * 86400000;
  await db.runAsync('INSERT INTO workouts (id, name, started_at, finished_at, routine_id) VALUES (4, ?, ?, ?, NULL)', 'Legs', legs, legs + 46 * 60000);
  await db.runAsync('INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (4, ?, 0)', 'squat');
  await db.runAsync('INSERT INTO workout_sets (workout_id, exercise_key, set_index, weight_kg, reps, rpe, warmup) VALUES (4, ?, 1, 80, 5, 8, 0)', 'squat');
  await db.runAsync(
    `INSERT INTO recents (source, food_ref, name, brand, kcal_per_100, used_at) VALUES (?, ?, ?, NULL, ?, ?)`,
    'custom', 'oats', 'Oats', 389, Date.now(),
  );
  await db.runAsync(
    `INSERT INTO recents (source, food_ref, name, brand, kcal_per_100, used_at) VALUES (?, ?, ?, NULL, ?, ?)`,
    'custom', 'chicken', 'Chicken breast', 165, Date.now() - 3600000,
  );
  await db.runAsync(
    `INSERT INTO recents (source, food_ref, name, brand, kcal_per_100, used_at) VALUES (?, ?, ?, NULL, ?, ?)`,
    'custom', 'yogurt', 'Yogurt', 61, Date.now() - 7200000,
  );
  await db.runAsync('INSERT INTO water_logs (date, ml, created_at) VALUES (?, 750, ?)', today, Date.now());
  await db.runAsync('INSERT INTO progress_photos (date, path, created_at) VALUES (?, ?, ?)', addDays(today, -21), 'demo-a', Date.now());
  await db.runAsync('INSERT INTO progress_photos (date, path, created_at) VALUES (?, ?, ?)', today, 'demo-b', Date.now());
  await db.runAsync('INSERT INTO achievements (id, unlocked_at) VALUES (?, ?)', 'first-log', Date.now());
}
