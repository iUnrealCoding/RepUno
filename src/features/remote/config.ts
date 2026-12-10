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
  purchasesEnabled: boolean;
  checkoutUrl: string;
  posthogKey: string;
  posthogHost: string;
  legalPrivacy: string;
  legalTerms: string;
};

export const defaultRemoteConfig: RemoteConfig = {
  features: {
    workouts: false,
    photos: false,
    measurements: false,
    reminders: false,
  },
  purchasesEnabled: false,
  checkoutUrl: '',
  posthogKey: '',
  posthogHost: 'https://us.i.posthog.com',
  legalPrivacy: '',
  legalTerms: '',
};

export function mergeRemoteConfig(value: unknown): RemoteConfig {
  const features = { ...defaultRemoteConfig.features };
  if (!value || typeof value !== 'object') return { ...defaultRemoteConfig, features };
  const incoming = (value as { features?: unknown }).features;
  const record = incoming && typeof incoming === 'object' ? (incoming as Record<string, unknown>) : {};
  for (const key of Object.keys(features) as (keyof RemoteFeatures)[]) {
    if (typeof record[key] === 'boolean') features[key] = record[key];
  }
  const recordRoot = value as Record<string, unknown>;
  const articles = parseArticles(recordRoot.articles);
  return {
    features,
    ...(articles ? { articles } : {}),
    purchasesEnabled: recordRoot.purchasesEnabled === true,
    checkoutUrl: typeof recordRoot.checkoutUrl === 'string' ? recordRoot.checkoutUrl : '',
    posthogKey: typeof recordRoot.posthogKey === 'string' ? recordRoot.posthogKey : '',
    posthogHost: typeof recordRoot.posthogHost === 'string' && recordRoot.posthogHost ? recordRoot.posthogHost : defaultRemoteConfig.posthogHost,
    legalPrivacy: typeof recordRoot.legalPrivacy === 'string' ? recordRoot.legalPrivacy : '',
    legalTerms: typeof recordRoot.legalTerms === 'string' ? recordRoot.legalTerms : '',
  };
}

function parseArticles(value: unknown): Article[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const articles = value.filter(isArticle);
  return articles.length > 0 ? articles : undefined;
}
