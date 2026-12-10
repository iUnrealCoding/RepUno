import { userDatabase } from './user';
import { e1rm, volumeKg } from '../features/train/e1rm';

export type TrainSet = {
  id: number;
  workoutId: number;
  exerciseKey: string;
  setIndex: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  warmup: boolean;
};

export type TrainWorkout = {
  id: number;
  name: string | null;
  startedAt: number;
  finishedAt: number | null;
  routineId: number | null;
};

export type CustomExercise = {
  id: number;
  name: string;
  muscle: string;
  equipment: string;
};

export type Routine = { id: number; name: string };

function customKey(id: number): string {
  return `c:${id}`;
}

export function isCustomKey(key: string): boolean {
  return key.startsWith('c:');
}

export async function listCustomExercises(): Promise<CustomExercise[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ id: number; name: string; muscle_group: string; equipment: string }>(
    'SELECT id, name, muscle_group, equipment FROM custom_exercises ORDER BY name',
  );
  return rows.map((row) => ({ id: row.id, name: row.name, muscle: row.muscle_group, equipment: row.equipment }));
}

export async function addCustomExercise(name: string, muscle: string, equipment: string): Promise<string> {
  const db = await userDatabase();
  const result = await db.runAsync(
    'INSERT INTO custom_exercises (name, muscle_group, equipment, created_at) VALUES (?, ?, ?, ?)',
    name.trim(),
    muscle,
    equipment,
    Date.now(),
  );
  return customKey(result.lastInsertRowId);
}

export async function activeWorkout(): Promise<TrainWorkout | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    name: string | null;
    started_at: number;
    finished_at: number | null;
    routine_id: number | null;
  }>('SELECT * FROM workouts WHERE finished_at IS NULL ORDER BY started_at DESC LIMIT 1');
  return row
    ? { id: row.id, name: row.name, startedAt: row.started_at, finishedAt: row.finished_at, routineId: row.routine_id }
    : null;
}

export async function startWorkout(routineId: number | null = null): Promise<number> {
  const existing = await activeWorkout();
  if (existing) return existing.id;
  const db = await userDatabase();
  const result = await db.runAsync(
    'INSERT INTO workouts (name, started_at, finished_at, routine_id) VALUES (NULL, ?, NULL, ?)',
    Date.now(),
    routineId,
  );
  const id = result.lastInsertRowId;
  if (routineId != null) {
    const keys = await db.getAllAsync<{ exercise_key: string; sort_order: number }>(
      'SELECT exercise_key, sort_order FROM routine_exercises WHERE routine_id = ? ORDER BY sort_order',
      routineId,
    );
    for (const key of keys) {
      await db.runAsync(
        'INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (?, ?, ?)',
        id,
        key.exercise_key,
        key.sort_order,
      );
    }
  }
  return id;
}

export async function workoutExercises(workoutId: number): Promise<string[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ exercise_key: string }>(
    'SELECT exercise_key FROM workout_exercises WHERE workout_id = ? ORDER BY sort_order',
    workoutId,
  );
  return rows.map((row) => row.exercise_key);
}

export async function addWorkoutExercise(workoutId: number, exerciseKey: string): Promise<void> {
  const db = await userDatabase();
  const existing = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM workout_exercises WHERE workout_id = ? AND exercise_key = ?',
    workoutId,
    exerciseKey,
  );
  if ((existing?.n ?? 0) > 0) return;
  const order = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM workout_exercises WHERE workout_id = ?',
    workoutId,
  );
  await db.runAsync(
    'INSERT INTO workout_exercises (workout_id, exercise_key, sort_order) VALUES (?, ?, ?)',
    workoutId,
    exerciseKey,
    order?.n ?? 0,
  );
}

export async function setsForWorkout(workoutId: number): Promise<TrainSet[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    workout_id: number;
    exercise_key: string;
    set_index: number;
    weight_kg: number | null;
    reps: number | null;
    rpe: number | null;
    warmup: number;
  }>('SELECT * FROM workout_sets WHERE workout_id = ? ORDER BY set_index', workoutId);
  return rows.map(mapSet);
}

export async function logSet(input: {
  workoutId: number;
  exerciseKey: string;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  warmup: boolean;
}): Promise<void> {
  const db = await userDatabase();
  const order = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(set_index), 0) + 1 AS n FROM workout_sets WHERE workout_id = ? AND exercise_key = ?',
    input.workoutId,
    input.exerciseKey,
  );
  await db.runAsync(
    'INSERT INTO workout_sets (workout_id, exercise_key, set_index, weight_kg, reps, rpe, warmup) VALUES (?, ?, ?, ?, ?, ?, ?)',
    input.workoutId,
    input.exerciseKey,
    order?.n ?? 1,
    input.weightKg,
    input.reps,
    input.rpe,
    input.warmup ? 1 : 0,
  );
}

export async function deleteSet(id: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('DELETE FROM workout_sets WHERE id = ?', id);
}

export async function previousSets(exerciseKey: string, beforeStartedAt: number): Promise<TrainSet[]> {
  const db = await userDatabase();
  const workout = await db.getFirstAsync<{ id: number }>(
    `SELECT w.id AS id FROM workouts w
     JOIN workout_sets s ON s.workout_id = w.id
     WHERE s.exercise_key = ? AND w.finished_at IS NOT NULL AND w.started_at < ?
     ORDER BY w.finished_at DESC LIMIT 1`,
    exerciseKey,
    beforeStartedAt,
  );
  if (!workout) return [];
  const rows = await db.getAllAsync<{
    id: number;
    workout_id: number;
    exercise_key: string;
    set_index: number;
    weight_kg: number | null;
    reps: number | null;
    rpe: number | null;
    warmup: number;
  }>('SELECT * FROM workout_sets WHERE workout_id = ? AND exercise_key = ? ORDER BY set_index', workout.id, exerciseKey);
  return rows.map(mapSet);
}

export async function bestE1rm(exerciseKey: string): Promise<number | null> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ weight_kg: number | null; reps: number | null; warmup: number }>(
    `SELECT s.weight_kg AS weight_kg, s.reps AS reps, s.warmup AS warmup
     FROM workout_sets s JOIN workouts w ON w.id = s.workout_id
     WHERE s.exercise_key = ? AND w.finished_at IS NOT NULL`,
    exerciseKey,
  );
  let best: number | null = null;
  for (const row of rows) {
    const estimate = e1rm(row.weight_kg, row.reps, row.warmup === 1);
    if (estimate != null && (best == null || estimate > best)) best = estimate;
  }
  return best;
}

export async function exerciseHistory(exerciseKey: string): Promise<{ workoutId: number; finishedAt: number; sets: TrainSet[] }[]> {
  const db = await userDatabase();
  const workouts = await db.getAllAsync<{ id: number; finished_at: number }>(
    `SELECT DISTINCT w.id AS id, w.finished_at AS finished_at
     FROM workouts w JOIN workout_sets s ON s.workout_id = w.id
     WHERE s.exercise_key = ? AND w.finished_at IS NOT NULL
     ORDER BY w.finished_at DESC`,
    exerciseKey,
  );
  const history = [];
  for (const workout of workouts) {
    const rows = await db.getAllAsync<{
      id: number;
      workout_id: number;
      exercise_key: string;
      set_index: number;
      weight_kg: number | null;
      reps: number | null;
      rpe: number | null;
      warmup: number;
    }>('SELECT * FROM workout_sets WHERE workout_id = ? AND exercise_key = ? ORDER BY set_index', workout.id, exerciseKey);
    history.push({ workoutId: workout.id, finishedAt: workout.finished_at, sets: rows.map(mapSet) });
  }
  return history;
}

export type WorkoutSummary = {
  volume: number;
  durationMs: number;
  prs: { exerciseKey: string; e1rm: number; delta: number | null }[];
};

export async function workoutPrs(workoutId: number): Promise<{ exerciseKey: string; e1rm: number; delta: number | null }[]> {
  const workout = await getWorkout(workoutId);
  if (!workout) return [];
  const sets = await setsForWorkout(workoutId);
  const prs: { exerciseKey: string; e1rm: number; delta: number | null }[] = [];
  const seen = new Set<string>();
  for (const set of sets) {
    if (seen.has(set.exerciseKey)) continue;
    seen.add(set.exerciseKey);
    const current = Math.max(
      ...sets.filter((item) => item.exerciseKey === set.exerciseKey).map((item) => e1rm(item.weightKg, item.reps, item.warmup) ?? 0),
    );
    if (current <= 0) continue;
    const prior = await priorBest(set.exerciseKey, workout.startedAt);
    if (prior == null || current > prior + 0.05) {
      prs.push({ exerciseKey: set.exerciseKey, e1rm: current, delta: prior == null ? null : Math.round((current - prior) * 10) / 10 });
    }
  }
  return prs;
}

export async function finishWorkout(workoutId: number): Promise<WorkoutSummary> {
  const db = await userDatabase();
  const workout = await getWorkout(workoutId);
  const sets = await setsForWorkout(workoutId);
  const prs = await workoutPrs(workoutId);
  const finished = Date.now();
  await db.runAsync('UPDATE workouts SET finished_at = ? WHERE id = ? AND finished_at IS NULL', finished, workoutId);
  const volume = sets.reduce((total, set) => total + volumeKg(set.weightKg, set.reps, set.warmup), 0);
  return { volume, durationMs: finished - (workout?.startedAt ?? finished), prs };
}

async function priorBest(exerciseKey: string, startedAt: number): Promise<number | null> {
  const db = await userDatabase();
  const workouts = await db.getAllAsync<{ id: number; started_at: number; finished_at: number | null }>(
    'SELECT id, started_at, finished_at FROM workouts',
  );
  let best: number | null = null;
  for (const workout of workouts) {
    if (workout.finished_at == null || Number(workout.started_at) >= startedAt) continue;
    const logged = await setsForWorkout(workout.id);
    for (const set of logged) {
      if (set.exerciseKey !== exerciseKey) continue;
      const estimate = e1rm(set.weightKg, set.reps, set.warmup);
      if (estimate != null && (best == null || estimate > best)) best = estimate;
    }
  }
  return best;
}

export async function listFinishedWorkouts(): Promise<(TrainWorkout & { volume: number; exercises: number })[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string | null;
    started_at: number;
    finished_at: number;
    routine_id: number | null;
  }>('SELECT * FROM workouts WHERE finished_at IS NOT NULL ORDER BY finished_at DESC');
  const list = [];
  for (const row of rows) {
    const sets = await setsForWorkout(row.id);
    const exercises = new Set(sets.map((set) => set.exerciseKey)).size;
    const volume = sets.reduce((total, set) => total + volumeKg(set.weightKg, set.reps, set.warmup), 0);
    list.push({
      id: row.id,
      name: row.name,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      routineId: row.routine_id,
      volume,
      exercises,
    });
  }
  return list;
}

export async function getWorkout(id: number): Promise<TrainWorkout | null> {
  const db = await userDatabase();
  const row = await db.getFirstAsync<{
    id: number;
    name: string | null;
    started_at: number;
    finished_at: number | null;
    routine_id: number | null;
  }>('SELECT * FROM workouts WHERE id = ?', id);
  return row
    ? { id: row.id, name: row.name, startedAt: row.started_at, finishedAt: row.finished_at, routineId: row.routine_id }
    : null;
}

export async function listRoutines(): Promise<Routine[]> {
  const db = await userDatabase();
  return db.getAllAsync<Routine>('SELECT id, name FROM routines ORDER BY created_at DESC');
}

export async function createRoutine(name: string, exerciseKeys: string[]): Promise<number> {
  const db = await userDatabase();
  const result = await db.runAsync('INSERT INTO routines (name, created_at) VALUES (?, ?)', name.trim(), Date.now());
  const id = result.lastInsertRowId;
  for (const [index, key] of exerciseKeys.entries()) {
    await db.runAsync(
      'INSERT INTO routine_exercises (routine_id, exercise_key, sort_order) VALUES (?, ?, ?)',
      id,
      key,
      index,
    );
  }
  return id;
}

export async function addRoutineExercise(routineId: number, exerciseKey: string): Promise<void> {
  const db = await userDatabase();
  const order = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM routine_exercises WHERE routine_id = ?',
    routineId,
  );
  await db.runAsync(
    'INSERT INTO routine_exercises (routine_id, exercise_key, sort_order) VALUES (?, ?, ?)',
    routineId,
    exerciseKey,
    order?.n ?? 0,
  );
}

export async function routineExercises(routineId: number): Promise<string[]> {
  const db = await userDatabase();
  const rows = await db.getAllAsync<{ exercise_key: string }>(
    'SELECT exercise_key FROM routine_exercises WHERE routine_id = ? ORDER BY sort_order',
    routineId,
  );
  return rows.map((row) => row.exercise_key);
}

export async function deleteRoutine(id: number): Promise<void> {
  const db = await userDatabase();
  await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?', id);
  await db.runAsync('DELETE FROM routines WHERE id = ?', id);
}

function mapSet(row: {
  id: number;
  workout_id: number;
  exercise_key: string;
  set_index: number;
  weight_kg: number | null;
  reps: number | null;
  rpe: number | null;
  warmup: number;
}): TrainSet {
  return {
    id: row.id,
    workoutId: row.workout_id,
    exerciseKey: row.exercise_key,
    setIndex: row.set_index,
    weightKg: row.weight_kg,
    reps: row.reps,
    rpe: row.rpe,
    warmup: row.warmup === 1,
  };
}
