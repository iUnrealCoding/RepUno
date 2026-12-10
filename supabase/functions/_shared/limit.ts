declare const Deno: { env: { get(name: string): string | undefined } };

/** True when the call is allowed. Only an explicit false from the RPC denies the request. */
export async function allow(bucket: string, maxHits: number, windowSeconds: number): Promise<boolean> {
  try {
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
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      console.error('consume_rate_limit rpc error', response.status, errorMessage(payload));
      return true;
    }
    if (payload === false) return false;
    if (payload === true) return true;
    console.error('consume_rate_limit unexpected payload');
    return true;
  } catch (error) {
    console.error('consume_rate_limit failed', error instanceof Error ? error.message : 'unknown');
    return true;
  }
}

function errorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) return '';
  const message = (payload as { message: unknown }).message;
  return typeof message === 'string' ? message : '';
}
