export type AiProvider = 'gemini' | 'openai' | 'anthropic' | 'compat';

export type AiSettings = {
  provider: AiProvider;
  model: string;
  compatBaseUrl: string | null;
};

export type AiSecrets = {
  gemini?: string;
  openai?: string;
  anthropic?: string;
  compatKey?: string;
  compatBaseUrl?: string;
};

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export type CoachImage = { mime: string; data: string };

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

export const COACH_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: { type: 'string' },
    includePlan: { type: 'boolean' },
    planName: { type: 'string' },
    days: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: 'string' },
          notes: { type: 'string' },
          exerciseIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['name', 'notes', 'exerciseIds'],
      },
    },
    estimateName: { type: 'string' },
    estimateKcal: { type: 'number' },
    estimateProteinG: { type: 'number' },
    estimateCarbsG: { type: 'number' },
    estimateFatG: { type: 'number' },
  },
  required: ['reply', 'includePlan', 'planName', 'days', 'estimateName', 'estimateKcal', 'estimateProteinG', 'estimateCarbsG', 'estimateFatG'],
} as const;

const GEMINI_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    includePlan: { type: 'BOOLEAN' },
    planName: { type: 'STRING' },
    days: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          notes: { type: 'STRING' },
          exerciseIds: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['name', 'notes', 'exerciseIds'],
      },
    },
    estimateName: { type: 'STRING' },
    estimateKcal: { type: 'NUMBER' },
    estimateProteinG: { type: 'NUMBER' },
    estimateCarbsG: { type: 'NUMBER' },
    estimateFatG: { type: 'NUMBER' },
  },
  required: ['reply', 'includePlan', 'planName', 'days', 'estimateName', 'estimateKcal', 'estimateProteinG', 'estimateCarbsG', 'estimateFatG'],
};

export function normalizeProvider(value: string | undefined): AiProvider {
  if (value === 'openai' || value === 'anthropic' || value === 'compat' || value === 'gemini') return value;
  return 'gemini';
}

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
          exerciseIds: Array.isArray(row.exerciseIds) ? row.exerciseIds.filter((id) => typeof id === 'string') : [],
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

export function geminiParts(user: string, image?: CoachImage): { text?: string; inlineData?: { mimeType: string; data: string } }[] {
  const parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] = [{ text: user }];
  if (image) parts.push({ inlineData: { mimeType: image.mime, data: image.data } });
  return parts;
}

export async function completeChat(settings: AiSettings, secrets: AiSecrets, system: string, user: string, image?: CoachImage): Promise<string> {
  const provider = settings.provider;
  if (image && provider !== 'gemini') throw new Error('vision_requires_gemini');
  if (image && image.data.length > 6_000_000) throw new Error('image_too_large');
  if (provider === 'gemini') {
    const key = secrets.gemini;
    if (!key) throw new Error('missing_key:gemini');
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: geminiParts(user, image) }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: GEMINI_SCHEMA },
        }),
      },
    );
    if (!response.ok) throw new Error(`gemini_${response.status}`);
    const payload = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
  }

  if (provider === 'anthropic') {
    const key = secrets.anthropic;
    if (!key) throw new Error('missing_key:anthropic');
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: settings.model,
        max_tokens: 2000,
        system,
        tools: [{ name: 'coach_response', description: 'Return the coach reply.', input_schema: COACH_SCHEMA }],
        tool_choice: { type: 'tool', name: 'coach_response' },
        messages: [{ role: 'user', content: user }],
      }),
    });
    if (!response.ok) throw new Error(`anthropic_${response.status}`);
    const payload = await response.json() as { content?: { type?: string; input?: unknown; text?: string }[] };
    const tool = payload.content?.find((block) => block.type === 'tool_use');
    if (tool?.input) return JSON.stringify(tool.input);
    return payload.content?.map((block) => block.text ?? '').join('') ?? '';
  }

  const key = provider === 'openai' ? secrets.openai : secrets.compatKey;
  const base = provider === 'openai' ? 'https://api.openai.com/v1' : (settings.compatBaseUrl || secrets.compatBaseUrl || '').replace(/\/$/, '');
  if (!key) throw new Error(`missing_key:${provider}`);
  if (!base) throw new Error('missing_key:compat_base_url');
  const response = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: settings.model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'coach_response', strict: true, schema: COACH_SCHEMA },
      },
    }),
  });
  if (!response.ok) throw new Error(`${provider}_${response.status}`);
  const payload = await response.json() as { choices?: { message?: { content?: string } }[] };
  return payload.choices?.[0]?.message?.content ?? '';
}
