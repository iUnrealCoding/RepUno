import { allow } from '../_shared/limit.ts';
import { completeChat, DEFAULT_GEMINI_MODEL, extractJson, normalizeProvider, parseCoachResult, type AiProvider, type AiSettings, type CoachImage } from '../_shared/providers.ts';

declare const Deno: { env: { get(name: string): string | undefined } };

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, apikey',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const user = await requireUser(request);
    const body = await request.json() as { mode?: string; message?: string; context?: unknown; image?: { mime?: string; data?: string } };
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) return json({ error: 'message_required' }, 400);
    const image = readImage(body.image);
    const permitted = await allow(image ? `vision:${user}` : `coach:${user}`, image ? 8 : 30, 3600);
    if (!permitted) return json({ error: 'rate_limited' }, 429);
    const settings = await loadSettings();
    const system = [
      'You are UnoRep, a fitness coach. You are not a doctor. Do not diagnose.',
      'Reply only as the JSON schema. Set includePlan true only when the athlete asked for a plan.',
      'Use exercise ids from the context when you know them. Estimates must be labeled as estimates.',
      'When mode is meal, estimate the photographed meal. Put the name and macros in the estimate fields and explain the guess in reply. Otherwise set estimate numbers to 0 and estimateName to an empty string.',
      `Mode: ${body.mode === 'plan' ? 'plan' : body.mode === 'meal' ? 'meal' : 'chat'}.`,
      `Athlete context: ${JSON.stringify(body.context ?? {})}`,
    ].join('\n');
    const raw = await completeChat(
      settings,
      {
        gemini: Deno.env.get('GEMINI_API_KEY'),
        openai: Deno.env.get('OPENAI_API_KEY'),
        anthropic: Deno.env.get('ANTHROPIC_API_KEY'),
        compatKey: Deno.env.get('AI_COMPAT_API_KEY'),
        compatBaseUrl: Deno.env.get('AI_COMPAT_BASE_URL'),
      },
      system,
      message,
      image,
    );
    const result = parseCoachResult(extractJson(raw));
    await saveTurn(user, message, result.reply);
    return json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'coach_failed';
    const status = message.startsWith('missing_key') ? 500 : message === 'unauthorized' ? 401 : message === 'rate_limited' ? 429 : message.startsWith('vision') || message === 'image_too_large' ? 400 : 502;
    return json({ error: message.split(':')[0] }, status);
  }
});

async function requireUser(request: Request): Promise<string> {
  const authorization = request.headers.get('Authorization') ?? '';
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { authorization, apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
  });
  if (!response.ok) throw new Error('unauthorized');
  const user = await response.json() as { id?: string };
  if (!user.id) throw new Error('unauthorized');
  return user.id;
}

async function loadSettings(): Promise<AiSettings> {
  const fallbackProvider = normalizeProvider(Deno.env.get('AI_PROVIDER'));
  const fallbackModel = Deno.env.get('AI_MODEL') || (fallbackProvider === 'gemini' ? DEFAULT_GEMINI_MODEL : 'gpt-4o-mini');
  try {
    const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/ai_settings?id=eq.1&select=provider,model,compat_base_url`, {
      headers: {
        apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
        authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''}`,
      },
    });
    if (!response.ok) throw new Error('settings');
    const rows = await response.json() as { provider?: string; model?: string; compat_base_url?: string | null }[];
    const row = rows[0];
    if (!row) return { provider: fallbackProvider, model: fallbackModel, compatBaseUrl: Deno.env.get('AI_COMPAT_BASE_URL') ?? null };
    return {
      provider: normalizeProvider(row.provider) as AiProvider,
      model: row.model || fallbackModel,
      compatBaseUrl: row.compat_base_url || Deno.env.get('AI_COMPAT_BASE_URL') || null,
    };
  } catch {
    return { provider: fallbackProvider, model: fallbackModel, compatBaseUrl: Deno.env.get('AI_COMPAT_BASE_URL') ?? null };
  }
}

async function saveTurn(userId: string, prompt: string, reply: string): Promise<void> {
  const base = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const headers = { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', prefer: 'return=representation' };
  const created = await fetch(`${base}/rest/v1/ai_conversations`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ user_id: userId, title: prompt.slice(0, 80) }),
  });
  if (!created.ok) return;
  const rows = await created.json() as { id?: string }[];
  const id = rows[0]?.id;
  if (!id) return;
  await fetch(`${base}/rest/v1/ai_messages`, {
    method: 'POST',
    headers,
    body: JSON.stringify([
      { conversation_id: id, role: 'user', content: prompt },
      { conversation_id: id, role: 'assistant', content: reply },
    ]),
  });
}

function readImage(value: { mime?: string; data?: string } | undefined): CoachImage | undefined {
  if (!value?.data) return undefined;
  const mime = value.mime === 'image/png' || value.mime === 'image/webp' ? value.mime : 'image/jpeg';
  return { mime, data: value.data };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
}
