import { e1rm, volumeKg } from '../train/e1rm';

export type VolumeSet = { exerciseKey: string; weightKg: number | null; reps: number | null; warmup: boolean };

export function volumeByMuscle(sets: VolumeSet[], muscleOf: (key: string) => string | null): { muscle: string; volume: number }[] {
  const totals = new Map<string, number>();
  for (const set of sets) {
    const muscle = muscleOf(set.exerciseKey);
    if (!muscle) continue;
    totals.set(muscle, (totals.get(muscle) ?? 0) + volumeKg(set.weightKg, set.reps, set.warmup));
  }
  return [...totals.entries()]
    .map(([muscle, volume]) => ({ muscle, volume }))
    .sort((a, b) => b.volume - a.volume);
}

/** Share of days within 10% of the calorie target. Empty days do not count as hits. */
export function nutritionAdherence(kcalByDay: number[], target: number): number {
  if (target <= 0 || kcalByDay.length === 0) return 0;
  const hits = kcalByDay.filter((kcal) => kcal > 0 && Math.abs(kcal - target) / target <= 0.1).length;
  return hits / kcalByDay.length;
}

export function bestEstimates(sets: { weightKg: number | null; reps: number | null; warmup: boolean }[]): number | null {
  let best: number | null = null;
  for (const set of sets) {
    const estimate = e1rm(set.weightKg, set.reps, set.warmup);
    if (estimate != null && (best == null || estimate > best)) best = estimate;
  }
  return best;
}
