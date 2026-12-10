export type ProgramDay = {
  nameEn: string;
  nameDe: string;
  exerciseIds: string[];
};

export type Program = {
  id: string;
  nameEn: string;
  nameDe: string;
  days: ProgramDay[];
};

/** Ready-made programs. Days become routines the athlete can start. */
export const PROGRAMS: Program[] = [
  {
    id: 'ppl',
    nameEn: 'Push Pull Legs',
    nameDe: 'Push Pull Legs',
    days: [
      { nameEn: 'Push', nameDe: 'Push', exerciseIds: ['bb-bench', 'ohp', 'incline-db-bench', 'lateral', 'pushdown'] },
      { nameEn: 'Pull', nameDe: 'Pull', exerciseIds: ['deadlift', 'pull-up', 'bb-row', 'face-pull', 'db-curl'] },
      { nameEn: 'Legs', nameDe: 'Beine', exerciseIds: ['squat', 'rdl', 'leg-press', 'lying-curl', 'stand-calf'] },
    ],
  },
  {
    id: 'upper-lower',
    nameEn: 'Upper / Lower',
    nameDe: 'Oberkörper / Unterkörper',
    days: [
      { nameEn: 'Upper A', nameDe: 'Oberkörper A', exerciseIds: ['bb-bench', 'bb-row', 'ohp', 'pulldown', 'ez-curl'] },
      { nameEn: 'Lower A', nameDe: 'Unterkörper A', exerciseIds: ['squat', 'rdl', 'lunge', 'leg-press', 'stand-calf'] },
      { nameEn: 'Upper B', nameDe: 'Oberkörper B', exerciseIds: ['incline-db-bench', 'pull-up', 'db-ohp', 'cable-row', 'pushdown'] },
      { nameEn: 'Lower B', nameDe: 'Unterkörper B', exerciseIds: ['front-squat', 'hip-thrust', 'lying-curl', 'split', 'seat-calf'] },
    ],
  },
  {
    id: 'full-body',
    nameEn: 'Full body',
    nameDe: 'Ganzkörper',
    days: [
      { nameEn: 'Full A', nameDe: 'Ganzkörper A', exerciseIds: ['squat', 'bb-bench', 'bb-row', 'rdl', 'plank'] },
      { nameEn: 'Full B', nameDe: 'Ganzkörper B', exerciseIds: ['deadlift', 'ohp', 'pull-up', 'split', 'db-curl'] },
      { nameEn: 'Full C', nameDe: 'Ganzkörper C', exerciseIds: ['leg-press', 'incline-db-bench', 'cable-row', 'hip-thrust', 'lateral'] },
    ],
  },
  {
    id: 'bro',
    nameEn: 'Body-part split',
    nameDe: 'Muskelgruppen-Split',
    days: [
      { nameEn: 'Chest', nameDe: 'Brust', exerciseIds: ['bb-bench', 'incline-db-bench', 'db-fly', 'push-up'] },
      { nameEn: 'Back', nameDe: 'Rücken', exerciseIds: ['deadlift', 'pulldown', 'bb-row', 'straight-arm'] },
      { nameEn: 'Shoulders', nameDe: 'Schultern', exerciseIds: ['ohp', 'lateral', 'rear-fly', 'face-pull'] },
      { nameEn: 'Arms', nameDe: 'Arme', exerciseIds: ['ez-curl', 'pushdown', 'hammer', 'oh-ext'] },
      { nameEn: 'Legs', nameDe: 'Beine', exerciseIds: ['squat', 'rdl', 'extension', 'lying-curl', 'stand-calf'] },
    ],
  },
  {
    id: 'strength',
    nameEn: 'Strength',
    nameDe: 'Kraft',
    days: [
      { nameEn: 'Squat day', nameDe: 'Kniebeuge', exerciseIds: ['squat', 'pause-squat', 'rdl', 'stand-calf'] },
      { nameEn: 'Bench day', nameDe: 'Bankdrücken', exerciseIds: ['bb-bench', 'cgbp', 'bb-row', 'pushdown'] },
      { nameEn: 'Deadlift day', nameDe: 'Kreuzheben', exerciseIds: ['deadlift', 'bb-row', 'hyperextension', 'hanging'] },
    ],
  },
  {
    id: 'minimal',
    nameEn: 'Two-day minimal',
    nameDe: 'Zwei Tage',
    days: [
      { nameEn: 'Day 1', nameDe: 'Tag 1', exerciseIds: ['squat', 'bb-bench', 'bb-row', 'plank'] },
      { nameEn: 'Day 2', nameDe: 'Tag 2', exerciseIds: ['rdl', 'ohp', 'pull-up', 'db-curl'] },
    ],
  },
];

/** If every working set reached the rep target, suggest +2.5 kg. The athlete still types the load. */
export function suggestOverload(previous: { reps: number | null; weightKg: number | null; warmup: boolean }[], targetReps = 8): number | null {
  const working = previous.filter((set) => !set.warmup && set.weightKg != null && set.reps != null);
  if (working.length === 0) return null;
  if (!working.every((set) => (set.reps ?? 0) >= targetReps)) return null;
  const top = Math.max(...working.map((set) => set.weightKg ?? 0));
  return Math.round((top + 2.5) * 10) / 10;
}
