import { defaultRemoteConfig, mergeRemoteConfig } from './config';

describe('remote config', () => {
  it('keeps safe defaults when the payload is missing or partial', () => {
    expect(mergeRemoteConfig(null)).toEqual(defaultRemoteConfig);
    expect(mergeRemoteConfig({ features: { workouts: true, photos: 'yes' } })).toEqual({
      ...defaultRemoteConfig,
      features: { ...defaultRemoteConfig.features, workouts: true },
    });
  });
});
