declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

Deno.serve(async (request) => {
  const userId = await userIdFrom(request);
  if (!userId) return json({ error: 'unauthorized' }, 401);
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/subscriptions?user_id=eq.${userId}&select=tier,status`, {
    headers: serviceHeaders(),
  });
  const rows = response.ok ? await response.json() as { tier?: string; status?: string }[] : [];
  const tier = rows[0]?.status === 'active' ? rows[0]?.tier ?? 'free' : 'free';
  return json({ tier, features: tier === 'pro' ? ['coach', 'analytics', 'plans'] : tier === 'plus' ? ['analytics', 'plans'] : ['log'] });
});

function serviceHeaders(): HeadersInit {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  return { apikey: key, authorization: `Bearer ${key}` };
}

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
