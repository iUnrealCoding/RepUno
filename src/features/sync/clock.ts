export function shouldReplaceLocal(localUpdatedAt: string | null, remoteUpdatedAt: string | null): boolean {
  if (!remoteUpdatedAt) return false;
  if (!localUpdatedAt) return true;
  return remoteUpdatedAt > localUpdatedAt;
}
