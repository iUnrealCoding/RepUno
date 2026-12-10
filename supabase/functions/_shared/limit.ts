declare const Deno: { env: { get(name: string): string | undefined } };

/** Returns true when the caller is inside the window. A missing RPC means the security migration is not applied yet. */
export async function allow(bucket: string, maxHits: number, windowSeconds: number): Promise<boolean> {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/consume_rate_limit`, {
    method: 'POST',
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ bucket, max_hits: maxHits, window_seconds: windowSeconds }),
  });
  if (response.status === 404) return true;
  if (!response.ok) return false;
  return (await response.json()) === true;
}
