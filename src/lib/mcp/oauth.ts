// Signing in to an MCP server, as the MCP authorization spec (2025-06-18) describes: the server's 401 names its
// protected-resource document (RFC 9728), which names its sign-in service; that service's metadata (RFC 8414) gives
// the addresses. This site registers itself there (RFC 7591), sends the person to sign in in a small window with a
// PKCE challenge, and gets a token for this server alone (the resource indicator, RFC 8707). Nothing Up never sees
// the password; the token stays in this browser (store.ts) and goes only to the server it is for.

import { authOf, setAuth, type McpAuth, type OAuthGrant } from './store';
import { NeedsSignIn, forget, reach, setRefresher } from './wire';

const CHANNEL = 'nothingup-mcp-oauth';
const CLIENTS = 'thorp.mcp.oauth-clients.v1';
const PENDING = 'thorp.mcp.oauth-pending.v1';
export const CALLBACK_PATH = '/settings/mcp/callback';
const redirectUri = (): string => `${location.origin}${CALLBACK_PATH}`;

interface AuthServer { issuer: string; authorization_endpoint: string; token_endpoint: string; registration_endpoint?: string; scopes_supported?: string[] }

async function getJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const { r } = await reach(url, { headers: { accept: 'application/json' } });
    return r.ok ? ((await r.json()) as Record<string, unknown>) : null;
  } catch { return null; }
}

/** The well-known address with the path inserted after it, then without: both shapes are in use. */
const wellKnown = (base: string, doc: string): string[] => {
  const u = new URL(base);
  const path = u.pathname.replace(/\/$/, '');
  return [...(path ? [`${u.origin}/.well-known/${doc}${path}`] : []), `${u.origin}/.well-known/${doc}`];
};

export async function discover(url: string, metadata?: string): Promise<{ as: AuthServer; scope?: string }> {
  let prm: Record<string, unknown> | null = null;
  for (const m of [...(metadata ? [metadata] : []), ...wellKnown(url, 'oauth-protected-resource')]) {
    prm = await getJson(m);
    if (prm) break;
  }
  const issuer = (prm?.authorization_servers as string[] | undefined)?.[0] ?? new URL(url).origin;
  let as: Record<string, unknown> | null = null;
  for (const m of [...wellKnown(issuer, 'oauth-authorization-server'), ...wellKnown(issuer, 'openid-configuration')]) {
    as = await getJson(m);
    if (as?.authorization_endpoint && as?.token_endpoint) break;
  }
  if (!as?.authorization_endpoint || !as?.token_endpoint) throw new Error('the server asks for a sign-in but does not say where; try an API key instead');
  const scopes = (prm?.scopes_supported as string[] | undefined) ?? (as.scopes_supported as string[] | undefined);
  return { as: as as unknown as AuthServer, scope: scopes?.join(' ') };
}

async function clientFor(as: AuthServer): Promise<string> {
  const key = `${as.issuer || as.authorization_endpoint}|${redirectUri()}`;
  const known = JSON.parse(localStorage.getItem(CLIENTS) || '{}') as Record<string, string>;
  if (known[key]) return known[key];
  if (!as.registration_endpoint) throw new Error('this server only lets in apps it already knows, so Nothing Up cannot sign in to it; try an API key');
  const { r } = await reach(as.registration_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      client_name: 'Nothing Up', client_uri: location.origin, redirect_uris: [redirectUri()],
      grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none',
    }),
  });
  if (!r.ok) throw new Error(`the sign-in service would not register Nothing Up (HTTP ${r.status})`);
  const id = String(((await r.json()) as { client_id?: string }).client_id || '');
  if (!id) throw new Error('the sign-in service registered Nothing Up but gave no client id');
  localStorage.setItem(CLIENTS, JSON.stringify({ ...known, [key]: id }));
  return id;
}

const b64url = (b: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = (n = 32): string => b64url(crypto.getRandomValues(new Uint8Array(n)));

async function tokenRequest(as: { token_endpoint: string }, form: Record<string, string>): Promise<Record<string, unknown>> {
  const { r } = await reach(as.token_endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams(form).toString(),
  });
  const d = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  if (!r.ok || !d.access_token) throw new Error(`the sign-in service refused: ${String(d.error_description || d.error || `HTTP ${r.status}`)}`);
  return d;
}

const grantFrom = (d: Record<string, unknown>, base: Omit<OAuthGrant, 'access'>): OAuthGrant => ({
  ...base,
  access: String(d.access_token),
  refresh: d.refresh_token ? String(d.refresh_token) : base.refresh,
  expires: typeof d.expires_in === 'number' ? Date.now() + d.expires_in * 1000 : undefined,
  scope: d.scope ? String(d.scope) : base.scope,
});

/**
 * Sign in to a server. Call it from the click itself: the window is opened before anything is awaited, or the
 * browser blocks it. Resolves when the person has signed in; rejects if they close the window or the service refuses.
 */
export async function signIn(url: string, hint?: NeedsSignIn): Promise<void> {
  const win = window.open('about:blank', 'nothingup-mcp-signin', 'width=520,height=720');
  if (!win) throw new Error('the browser blocked the sign-in window; allow pop-ups for this site');
  try {
    const { as, scope } = await discover(url, hint?.metadata);
    const clientId = await clientFor(as);
    const verifier = random(48);
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const state = random(16);
    const want = hint?.scope || scope;
    const go = new URL(as.authorization_endpoint);
    Object.entries({
      response_type: 'code', client_id: clientId, redirect_uri: redirectUri(), code_challenge: challenge,
      code_challenge_method: 'S256', state, resource: url, ...(want ? { scope: want } : {}),
    }).forEach(([k, v]) => go.searchParams.set(k, v));
    sessionStorage.setItem(PENDING, JSON.stringify({ state, url }));
    win.location.href = go.href;

    const code = await new Promise<string>((resolve, reject) => {
      const ch = new BroadcastChannel(CHANNEL);
      const closed = window.setInterval(() => { if (win.closed) { done(); reject(new Error('the sign-in window was closed')); } }, 600);
      const done = (): void => { window.clearInterval(closed); ch.close(); };
      ch.onmessage = (e: MessageEvent<{ code?: string; state?: string; error?: string }>) => {
        if (e.data.state !== state) return;
        done();
        if (e.data.code) resolve(e.data.code); else reject(new Error(`sign-in refused: ${e.data.error || 'no reason given'}`));
      };
    });
    const d = await tokenRequest(as, {
      grant_type: 'authorization_code', code, redirect_uri: redirectUri(), client_id: clientId, code_verifier: verifier, resource: url,
    });
    setAuth(url, { kind: 'oauth', grant: grantFrom(d, { clientId, tokenEndpoint: as.token_endpoint, resource: url }) });
    forget(url);
  } catch (e) {
    if (!win.closed) win.close();
    throw e;
  } finally {
    sessionStorage.removeItem(PENDING);
  }
}

/** The callback page's part: hand the code to the window that asked, then close. */
export function finishSignIn(): { ok: boolean; message: string } {
  const p = new URLSearchParams(location.search);
  const state = p.get('state') || '';
  const msg = { code: p.get('code') || undefined, state, error: p.get('error_description') || p.get('error') || undefined };
  const ch = new BroadcastChannel(CHANNEL);
  ch.postMessage(msg);
  ch.close();
  window.setTimeout(() => window.close(), 400);
  return msg.code ? { ok: true, message: 'Signed in. This window closes by itself.' } : { ok: false, message: `Sign-in did not finish: ${msg.error || 'no code came back'}` };
}

setRefresher(async (auth, url) => {
  if (!auth.grant.refresh) return null;
  const d = await tokenRequest({ token_endpoint: auth.grant.tokenEndpoint }, {
    grant_type: 'refresh_token', refresh_token: auth.grant.refresh, client_id: auth.grant.clientId, resource: auth.grant.resource,
  });
  const next: McpAuth = { kind: 'oauth', grant: grantFrom(d, auth.grant) };
  setAuth(url, next);
  return next;
});

export const signedIn = (url: string): McpAuth | undefined => authOf(url);
export function signOut(url: string): void { setAuth(url, null); forget(url); }
