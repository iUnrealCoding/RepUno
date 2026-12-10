export type HealthSample = {
  id: string;
  kind: 'workout' | 'weight' | 'sleep' | 'steps';
  startAt: number;
  endAt: number | null;
  value: number | null;
  unit: string | null;
};

const INTERESTING = new Set([
  'HKQuantityTypeIdentifierBodyMass',
  'HKQuantityTypeIdentifierStepCount',
  'HKCategoryTypeIdentifierSleepAnalysis',
]);

export function parseHealthXml(xml: string): HealthSample[] {
  const samples: HealthSample[] = [];
  const tags = xml.matchAll(/<(Record|Workout)\b([^>]*?)\/?>/g);
  for (const tag of tags) {
    const kind = tag[1];
    const attrs = tag[2] ?? '';
    const type = attr(attrs, 'type') ?? attr(attrs, 'workoutActivityType');
    const start = appleDate(attr(attrs, 'startDate'));
    if (!type || start == null) continue;
    const end = appleDate(attr(attrs, 'endDate'));
    if (kind === 'Workout') {
      samples.push({
        id: `workout:${type}:${start}`,
        kind: 'workout',
        startAt: start,
        endAt: end,
        value: end == null ? null : Math.round((end - start) / 60000),
        unit: type.replace('HKWorkoutActivityType', ''),
      });
      continue;
    }
    if (!INTERESTING.has(type)) continue;
    const raw = attr(attrs, 'value');
    if (type === 'HKQuantityTypeIdentifierBodyMass') {
      const kg = toKg(Number(raw), attr(attrs, 'unit'));
      if (kg == null) continue;
      samples.push({ id: `weight:${start}:${kg}`, kind: 'weight', startAt: start, endAt: end, value: kg, unit: 'kg' });
    } else if (type === 'HKQuantityTypeIdentifierStepCount') {
      const steps = Number(raw);
      if (!Number.isFinite(steps)) continue;
      samples.push({ id: `steps:${start}:${steps}`, kind: 'steps', startAt: start, endAt: end, value: steps, unit: 'count' });
    } else if (raw?.includes('Asleep') && end != null) {
      samples.push({
        id: `sleep:${start}`,
        kind: 'sleep',
        startAt: start,
        endAt: end,
        value: Math.round(((end - start) / 3600000) * 10) / 10,
        unit: 'h',
      });
    }
  }
  return samples;
}

function attr(source: string, name: string): string | null {
  const match = source.match(new RegExp(`\\b${name}="([^"]*)"`));
  return match?.[1] ?? null;
}

export function appleDate(value: string | null): number | null {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-]\d{4})$/);
  if (!match) return null;
  const parsed = Date.parse(`${match[1]}T${match[2]}${match[3]}`);
  return Number.isFinite(parsed) ? parsed : null;
}

function toKg(value: number, unit: string | null): number | null {
  if (!Number.isFinite(value)) return null;
  if (unit === 'lb') return Math.round(value * 0.45359237 * 10) / 10;
  return value;
}
