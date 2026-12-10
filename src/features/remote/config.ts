import { isArticle, type Article } from '../academy/articles';

/** Fetched at launch and cached. Unknown or missing values stay on these defaults. */
export const REMOTE_CONFIG_URL = 'https://raw.githubusercontent.com/iUnrealCoding/RepUno/main/remote/config.json';

export type RemoteFeatures = {
  workouts: boolean;
  photos: boolean;
  measurements: boolean;
  reminders: boolean;
};

export type RemoteConfig = {
  features: RemoteFeatures;
  articles?: Article[];
};

export const defaultRemoteConfig: RemoteConfig = {
  features: {
    workouts: false,
    photos: false,
    measurements: false,
    reminders: false,
  },
};

export function mergeRemoteConfig(value: unknown): RemoteConfig {
  const features = { ...defaultRemoteConfig.features };
  if (!value || typeof value !== 'object') return { features };
  const incoming = (value as { features?: unknown }).features;
  if (!incoming || typeof incoming !== 'object') return { features };
  const record = incoming as Record<string, unknown>;
  for (const key of Object.keys(features) as (keyof RemoteFeatures)[]) {
    if (typeof record[key] === 'boolean') features[key] = record[key];
  }
  const articles = parseArticles((value as { articles?: unknown }).articles);
  return articles ? { features, articles } : { features };
}

function parseArticles(value: unknown): Article[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const articles = value.filter(isArticle);
  return articles.length > 0 ? articles : undefined;
}
