export type CheckIn = {
  sleepHours: number;
  sleepQuality: number;
  stress: number;
  energy: number;
  soreness: Record<string, number>;
};

/** 0–100. Sleep hours and quality lead. High stress or soreness lowers it. */
export function readinessScore(input: CheckIn): number {
  const sleep = Math.max(0, Math.min(1, input.sleepHours / 8)) * 40;
  const quality = (Math.max(1, Math.min(5, input.sleepQuality)) / 5) * 20;
  const energy = (Math.max(1, Math.min(5, input.energy)) / 5) * 20;
  const stress = ((6 - Math.max(1, Math.min(5, input.stress))) / 5) * 10;
  const values = Object.values(input.soreness);
  const averageSoreness = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 1;
  const soreness = ((6 - Math.max(1, Math.min(5, averageSoreness))) / 5) * 10;
  return Math.round(sleep + quality + energy + stress + soreness);
}

export function recoveryAdvice(score: number | null): 'rest' | 'deload' | 'train' {
  if (score == null) return 'train';
  if (score < 40) return 'rest';
  if (score < 60) return 'deload';
  return 'train';
}

/** Muscles trained in the last two days are recovering. Others are ready. */
export function muscleState(lastTrainedDay: string | null, today: string): 'recovering' | 'ready' {
  if (!lastTrainedDay) return 'ready';
  const [y, m, d] = today.split('-').map(Number);
  const [ly, lm, ld] = lastTrainedDay.split('-').map(Number);
  const todayDate = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  const lastDate = Date.UTC(ly ?? 1970, (lm ?? 1) - 1, ld ?? 1);
  const days = Math.round((todayDate - lastDate) / 86_400_000);
  return days <= 2 ? 'recovering' : 'ready';
}
