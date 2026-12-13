// The internet member's session (25 November): a key shown once, traded for a token, kept in this browser. The
// dashboard's cookie (lib/login.ts) is the *operator's*; this is the member's, and on the internet-facing site it is
// the only credential carried. The master key is never stored after the exchange.

const TOKEN_KEY = 'thorp.member.token';

export const memberToken = (): string => {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
};

export const setMemberToken = (token: string): void => {
  try { localStorage.setItem(TOKEN_KEY, token); } catch { /* blocked */ }
};

export const clearMemberToken = (): void => {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* blocked */ }
};

async function v1<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = memberToken();
  const r = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await r.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!r.ok) throw new Error((body as { error?: string } | null)?.error || `${r.status} ${r.statusText}`);
  return body as T;
}

export const memberGet = <T,>(path: string): Promise<T> => v1<T>(path);
export const memberPost = <T,>(path: string, body: unknown): Promise<T> =>
  v1<T>(path, { method: 'POST', body: JSON.stringify(body) });

/** Trade the once-shown key for a session token and keep it in this browser (never the key). */
export async function exchangeKey(key: string): Promise<string> {
  const out = await memberPost<{ token: string }>('/api/v1/token', { key });
  setMemberToken(out.token);
  return out.token;
}

/** Join (7 December): mint an account and get its key, **shown once**. The country decides the tax on what the
 *  member buys (backend pricing.py); the business tax number is optional. */
export const registerMember = (body: { handle?: string; country: string; tax_id?: string }): Promise<{ key: string; handle: string }> =>
  memberPost('/api/v1/register', { ...body, accept: true });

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
