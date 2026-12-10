import { allow } from '../_shared/limit.ts';

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Promise<Response>): void };

/** Turns a username into a session without returning the email address. */
Deno.serve(async (request) => {
  const body = await request.json() as { username?: string; password?: string };
  const username = body.username?.trim().toLowerCase() ?? '';
  const password = body.password ?? '';
  if (!username || !password) return json({ error: 'invalid' }, 400);
  const ip = (request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0]?.trim() || 'unknown';
  const [byName, byIp] = await Promise.all([
    allow(`signin:${username}`, 8, 900),
    allow(`signin-ip:${ip}`, 20, 900),
  ]);
  if (!byName || !byIp) return json({ error: 'rate_limited' }, 429);
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const found = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/profiles?username=eq.${encodeURIComponent(username)}&select=id`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  const profiles = found.ok ? await found.json() as { id: string }[] : [];
  const id = profiles[0]?.id;
  if (!id) return json({ error: 'invalid' }, 401);
  const emailResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/admin/users/${id}`, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  const account = emailResponse.ok ? await emailResponse.json() as { email?: string } : {};
  if (!account.email) return json({ error: 'invalid' }, 401);
  const token = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
    body: JSON.stringify({ email: account.email, password }),
  });
  if (!token.ok) return json({ error: 'invalid' }, 401);
  const session = await token.json() as { access_token?: string; refresh_token?: string };
  return json({ access_token: session.access_token, refresh_token: session.refresh_token });
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}
