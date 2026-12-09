export function shouldReplaceFoodDatabase(
  existing: { kind: string | null; build: string | null },
  bundledBuild: string,
): boolean {
  if (existing.kind !== 'full') return true;
  // A starter bundle must not wipe a full database downloaded in Expo Go.
  if (bundledBuild === 'sample') return false;
  return existing.build !== bundledBuild;
}