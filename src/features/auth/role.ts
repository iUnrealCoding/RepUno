export type SignedInRole = 'user' | 'trainer' | 'admin';

export function accountRole(value: unknown): SignedInRole {
  return value === 'admin' || value === 'trainer' ? value : 'user';
}

export function usernameKey(value: string): string {
  return value.trim().toLowerCase();
}
