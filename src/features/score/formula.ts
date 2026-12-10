export type ScoreParts = {
  workoutsLast7: number;
  adherence: number;
  readiness: number | null;
};

export type ScoreBreakdown = {
  total: number;
  training: number;
  nutrition: number;
  recovery: number;
};

/**
 * Training consistency is up to 40 (4 sessions in 7 days).
 * Nutrition adherence is up to 35.
 * The latest readiness score is up to 25. No check-in contributes 0.
 */
export function unoRepScore(input: ScoreParts): ScoreBreakdown {
  const training = Math.round(Math.min(1, input.workoutsLast7 / 4) * 40);
  const nutrition = Math.round(Math.max(0, Math.min(1, input.adherence)) * 35);
  const recovery = Math.round(((input.readiness ?? 0) / 100) * 25);
  return { total: training + nutrition + recovery, training, nutrition, recovery };
}

export type BadgeStats = {
  workouts: number;
  prs: number;
  streak: number;
  weighIns: number;
  photos: number;
  checkins: number;
  daysLogged: number;
  onTargetDays: number;
  volume: number;
  musclesThisWeek: number;
  routines: number;
  customExercises: number;
  measurements: number;
  bestReadiness: number;
  sets: number;
  comeback: boolean;
};

export type Badge = {
  id: string;
  nameEn: string;
  nameDe: string;
  test: (stats: BadgeStats) => boolean;
};

const ROWS: [string, string, string, (stats: BadgeStats) => boolean][] = [
  ['first_workout', 'First session', 'Erste Einheit', (stats) => stats.workouts >= 1],
  ['first_workout', 'First session', 'Erste Einheit', (s) => s.workouts >= 1],
  ['ten_workouts', 'Ten sessions', 'Zehn Einheiten', (s) => s.workouts >= 10],
  ['twenty_five', 'Twenty-five sessions', '25 Einheiten', (s) => s.workouts >= 25],
  ['fifty', 'Fifty sessions', '50 Einheiten', (s) => s.workouts >= 50],
  ['first_pr', 'First PR', 'Erster PR', (s) => s.prs >= 1],
  ['five_prs', 'Five PRs', 'Fünf PRs', (s) => s.prs >= 5],
  ['streak_3', '3-day streak', '3-Tage-Serie', (s) => s.streak >= 3],
  ['streak_7', '7-day streak', '7-Tage-Serie', (s) => s.streak >= 7],
  ['streak_14', '14-day streak', '14-Tage-Serie', (s) => s.streak >= 14],
  ['streak_30', '30-day streak', '30-Tage-Serie', (s) => s.streak >= 30],
  ['weigh_in', 'First weigh-in', 'Erstes Wiegen', (s) => s.weighIns >= 1],
  ['five_weigh', 'Five weigh-ins', 'Fünf Wiegungen', (s) => s.weighIns >= 5],
  ['photo', 'Progress photo', 'Fortschrittsfoto', (s) => s.photos >= 1],
  ['checkin', 'First check-in', 'Erster Check-in', (s) => s.checkins >= 1],
  ['seven_checkins', 'Seven check-ins', 'Sieben Check-ins', (s) => s.checkins >= 7],
  ['log_7', 'Week of meals', 'Woche mit Mahlzeiten', (s) => s.daysLogged >= 7],
  ['target_3', 'Three days on target', 'Drei Tage im Ziel', (s) => s.onTargetDays >= 3],
  ['target_7', 'Seven days on target', 'Sieben Tage im Ziel', (s) => s.onTargetDays >= 7],
  ['volume_10k', '10,000 kg', '10.000 kg', (s) => s.volume >= 10_000],
  ['volume_50k', '50,000 kg', '50.000 kg', (s) => s.volume >= 50_000],
  ['three_muscles', 'Three muscles this week', 'Drei Muskeln diese Woche', (s) => s.musclesThisWeek >= 3],
  ['routine', 'Routine saved', 'Plan gesichert', (s) => s.routines >= 1],
  ['custom', 'Custom exercise', 'Eigene Übung', (s) => s.customExercises >= 1],
  ['tape', 'Measurements', 'Maße', (s) => s.measurements >= 1],
  ['ready_80', 'Readiness 80', 'Bereitschaft 80', (s) => s.bestReadiness >= 80],
  ['sets_100', '100 sets', '100 Sätze', (s) => s.sets >= 100],
  ['sets_500', '500 sets', '500 Sätze', (s) => s.sets >= 500],
  ['comeback', 'Back after a break', 'Zurück nach Pause', (s) => s.comeback],
  ['workouts_5', 'Five sessions', 'Fünf Einheiten', (s) => s.workouts >= 5],
  ['photos_4', 'Four photos', 'Vier Fotos', (stats) => stats.photos >= 4],
];

export const BADGES: Badge[] = ROWS.map(([id, nameEn, nameDe, test]) => ({ id, nameEn, nameDe, test }));

export function newlyEarned(stats: BadgeStats, already: string[]): Badge[] {
  const owned = new Set(already);
  return BADGES.filter((badge) => badge.test(stats) && !owned.has(badge.id));
}
