/** Epley estimate. Warm-up sets and missing loads are not estimates. */
export function e1rm(weightKg: number | null, reps: number | null, warmup = false): number | null {
  if (warmup || weightKg == null || reps == null || weightKg <= 0 || reps <= 0) return null;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export function volumeKg(weightKg: number | null, reps: number | null, warmup = false): number {
  if (warmup || weightKg == null || reps == null || weightKg <= 0 || reps <= 0) return 0;
  return weightKg * reps;
}
