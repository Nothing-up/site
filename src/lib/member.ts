// Unified account API helper for consent, memory, and LMS endpoints (/api/v1/*).
//
// Uses the unified HttpOnly session cookie (`credentials: 'same-origin'`) from lib/login.ts.
// If a legacy browser still holds a `thorp.member.token` from before unification, it is sent
// alongside the cookie so existing sessions degrade smoothly.

const LEGACY_TOKEN_KEY = 'thorp.member.token';

export const memberToken = (): string => {
  try { return localStorage.getItem(LEGACY_TOKEN_KEY) || ''; } catch { return ''; }
};

export const clearMemberToken = (): void => {
  try { localStorage.removeItem(LEGACY_TOKEN_KEY); } catch { /* blocked */ }
};

async function v1<T>(path: string, init: RequestInit = {}): Promise<T> {
  const legacyToken = memberToken();
  const r = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(legacyToken ? { Authorization: `Bearer ${legacyToken}` } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await r.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!r.ok) throw new Error((body as { error?: string; detail?: string } | null)?.error || (body as { detail?: string } | null)?.detail || `${r.status} ${r.statusText}`);
  return body as T;
}

export const memberGet = <T,>(path: string): Promise<T> => v1<T>(path);
export const memberPost = <T,>(path: string, body: unknown): Promise<T> =>
  v1<T>(path, { method: 'POST', body: JSON.stringify(body) });

export interface MemberMemory {
  id: number; kind: string; text: string; about: string | null; created_at: string | null;
}
export interface MemberConsent {
  handle: string; post_training: boolean; terms: string; updated_at: string | null;
}
export interface MemberVsm {
  handle: string; scope: string; consent: MemberConsent; memory_count: number;
  systems: { key: string; name: string; about: string }[];
}
