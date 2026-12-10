export type CoachResult = {
  reply: string;
  includePlan: boolean;
  planName: string;
  days: { name: string; notes: string; exerciseIds: string[] }[];
  estimateName: string;
  estimateKcal: number;
  estimateProteinG: number;
  estimateCarbsG: number;
  estimateFatG: number;
};

export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced?.[1]?.trim() ?? trimmed;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('The model did not return JSON.');
  return JSON.parse(body.slice(start, end + 1));
}

export function parseCoachResult(value: unknown): CoachResult {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const days = Array.isArray(record.days)
    ? record.days.flatMap((day) => {
        if (!day || typeof day !== 'object') return [];
        const row = day as Record<string, unknown>;
        return [{
          name: typeof row.name === 'string' ? row.name : 'Day',
          notes: typeof row.notes === 'string' ? row.notes : '',
          exerciseIds: Array.isArray(row.exerciseIds) ? row.exerciseIds.filter((id): id is string => typeof id === 'string') : [],
        }];
      })
    : [];
  return {
    reply: typeof record.reply === 'string' ? record.reply : '',
    includePlan: record.includePlan === true,
    planName: typeof record.planName === 'string' ? record.planName : '',
    days,
    estimateName: typeof record.estimateName === 'string' ? record.estimateName : '',
    estimateKcal: numberOrZero(record.estimateKcal),
    estimateProteinG: numberOrZero(record.estimateProteinG),
    estimateCarbsG: numberOrZero(record.estimateCarbsG),
    estimateFatG: numberOrZero(record.estimateFatG),
  };
}

function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
