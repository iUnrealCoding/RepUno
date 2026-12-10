import NetInfo from '@react-native-community/netinfo';
import { File, Paths } from 'expo-file-system';

import { downloadFoodDatabases } from '../../db/food';
import { REMOTE_CONFIG_URL, defaultRemoteConfig, mergeRemoteConfig, type RemoteConfig } from './config';

export async function syncFoodDatabasesOnWifi(): Promise<boolean> {
  const state = await NetInfo.fetch();
  const unmetered = state.type === 'wifi' || state.type === 'ethernet';
  if (!unmetered || state.isConnected === false) return false;
  return downloadFoodDatabases(() => {}, { onlyIfNewer: true });
}

export async function refreshRemoteConfig(): Promise<RemoteConfig> {
  const cached = readRemoteConfig();
  try {
    const response = await fetch(REMOTE_CONFIG_URL, {
      headers: { Accept: 'application/json', 'User-Agent': 'RepUno' },
    });
    if (!response.ok) return cached;
    const merged = mergeRemoteConfig(await response.json());
    const file = configFile();
    if (file.exists) file.delete();
    file.create();
    await file.write(JSON.stringify(merged));
    return merged;
  } catch {
    return cached;
  }
}

export function readRemoteConfig(): RemoteConfig {
  try {
    const file = configFile();
    if (!file.exists) return defaultRemoteConfig;
    return mergeRemoteConfig(JSON.parse(file.textSync()));
  } catch {
    return defaultRemoteConfig;
  }
}

function configFile(): File {
  return new File(Paths.document, 'remote-config.json');
}
