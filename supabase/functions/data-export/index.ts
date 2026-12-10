declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

Deno.serve(async (request) => {
  const userId = await userIdFrom(request);
  if (!userId) return json({ error: 'unauthorized' }, 401);
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const headers = { apikey: key, authorization: `Bearer ${key}` };
  const snapshot = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/user_snapshots?user_id=eq.${userId}&select=payload,updated_at`, { headers });
  const profile = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/profiles?id=eq.${userId}&select=username,display_name,role`, { headers });
  return json({
    profile: profile.ok ? await profile.json() : [],
    snapshot: snapshot.ok ? await snapshot.json() : [],
  });
});

async function userIdFrom(request: Request): Promise<string | null> {
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { authorization: request.headers.get('Authorization') ?? '', apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
  });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string };
  return user.id ?? null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}
