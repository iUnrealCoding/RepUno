import { completeChat, extractJson, normalizeProvider, parseCoachResult, type AiProvider, type AiSettings } from '../_shared/providers.ts';

declare const Deno: { env: { get(name: string): string | undefined } };

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, apikey',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const user = await requireUser(request);
    const body = await request.json() as { mode?: string; message?: string; context?: unknown };
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) return json({ error: 'message_required' }, 400);
    const settings = await loadSettings();
    const system = [
      'You are UnoRep, a fitness coach. You are not a doctor. Do not diagnose.',
      'Reply only as the JSON schema. Set includePlan true only when the athlete asked for a plan.',
      'Use exercise ids from the context when you know them. Estimates must be labeled as estimates.',
      `Mode: ${body.mode === 'plan' ? 'plan' : 'chat'}.`,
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
    );
    const result = parseCoachResult(extractJson(raw));
    await saveTurn(user, message, result.reply);
    return json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'coach_failed';
    const status = message.startsWith('missing_key') ? 500 : message === 'unauthorized' ? 401 : 502;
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
  const fallbackModel = Deno.env.get('AI_MODEL') || (fallbackProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini');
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

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
}
