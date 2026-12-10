import { readRemoteConfig } from '../remote/sync';

/** No-op until remote config sets posthogKey. */
export async function track(event: string, properties: Record<string, string | number | boolean> = {}): Promise<void> {
  const config = readRemoteConfig();
  if (!config.posthogKey) return;
  await fetch(`${config.posthogHost}/capture/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ api_key: config.posthogKey, event, properties, distinct_id: 'device' }),
  }).catch(() => undefined);
}
