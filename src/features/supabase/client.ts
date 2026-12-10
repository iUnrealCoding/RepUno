import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { readRemoteConfig } from '../remote/sync';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './public';

const CHUNK = 1800;

const webStorage = {
  getItem: (key: string) => Promise.resolve(globalThis.localStorage?.getItem(key) ?? null),
  setItem: (key: string, value: string) => {
    globalThis.localStorage?.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    globalThis.localStorage?.removeItem(key);
    return Promise.resolve();
  },
};

const storage = {
  async getItem(key: string): Promise<string | null> {
    const count = await SecureStore.getItemAsync(`${key}.n`);
    if (!count) return SecureStore.getItemAsync(key);
    const parts = await Promise.all(
      Array.from({ length: Number(count) }, (_, index) => SecureStore.getItemAsync(`${key}.${index}`)),
    );
    return parts.every((part) => part != null) ? parts.join('') : null;
  },
  async setItem(key: string, value: string): Promise<void> {
    const chunks = Math.max(1, Math.ceil(value.length / CHUNK));
    await SecureStore.setItemAsync(`${key}.n`, String(chunks));
    await Promise.all(
      Array.from({ length: chunks }, (_, index) => SecureStore.setItemAsync(`${key}.${index}`, value.slice(index * CHUNK, (index + 1) * CHUNK))),
    );
  },
  async removeItem(key: string): Promise<void> {
    const count = Number((await SecureStore.getItemAsync(`${key}.n`)) ?? '0');
    await SecureStore.deleteItemAsync(`${key}.n`).catch(() => undefined);
    await SecureStore.deleteItemAsync(key).catch(() => undefined);
    await Promise.all(Array.from({ length: count }, (_, index) => SecureStore.deleteItemAsync(`${key}.${index}`).catch(() => undefined)));
  },
};

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (client) return client;
  const remote = readRemoteConfig();
  const url = typeof remote === 'object' && 'supabaseUrl' in remote ? String((remote as { supabaseUrl?: string }).supabaseUrl || SUPABASE_URL) : SUPABASE_URL;
  client = createClient(url, SUPABASE_PUBLISHABLE_KEY, {
    auth: { storage: Platform.OS === 'web' ? webStorage : storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  return client;
}
