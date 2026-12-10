/** `fooddb-YYYYMMDD-<run>` sorts by date, then by run number. Other ids do not. */
export function foodBuildOrder(build: string): [number, number] | null {
  const match = /^fooddb-(\d{8})-(\d+)$/.exec(build);
  if (!match) return null;
  return [Number(match[1]), Number(match[2])];
}

/** True when `candidate` should replace an installed build. A missing install is always older. */
export function isNewerFoodBuild(candidate: string, installed: string | null): boolean {
  if (!installed) return true;
  const next = foodBuildOrder(candidate);
  const current = foodBuildOrder(installed);
  if (next && current) {
    if (next[0] !== current[0]) return next[0] > current[0];
    return next[1] > current[1];
  }
  return candidate !== installed;
}

export function shouldReplaceFoodDatabase(
  existing: { kind: string | null; build: string | null },
  bundledBuild: string,
): boolean {
  if (existing.kind !== 'full') return true;
  // A starter bundle must not wipe a full database the phone already downloaded.
  if (bundledBuild === 'sample') return false;
  // A downloaded database newer than the one inside the app stays in place.
  return isNewerFoodBuild(bundledBuild, existing.build);
}