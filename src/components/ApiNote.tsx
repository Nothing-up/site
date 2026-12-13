// One line under a page's heading that says what the API's caches said about its data (thorp/dash/cache.py, phase 4a of
// the server.py refactor, 19 November): that it could not be read at all (a cold cache whose computation failed answers
// 503, which used to leave an empty table that said "reading…" for ever), that it is old because the refresh behind it
// failed, or that it is only the fallback while the first computation finishes. A fresh answer draws nothing.

import type { ApiState } from '@/lib/useApi';
import { alertCls } from '@/lib/ui';

const OLD_MS = 15 * 60 * 1000; // a cache refreshes in minutes: older than this says so even when nothing failed

/** "06:23 yesterday", "06:23", "Mon 06:23": the time of the answer in the reader's own zone, with its day when not today. */
export function asOfWords(at: Date, now: Date = new Date()): string {
  const hm = at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime()) / 86400000);
  if (days <= 0) return hm;
  if (days === 1) return `${hm} yesterday`;
  return `${at.toLocaleDateString([], { weekday: 'short' })} ${hm}`;
}

export default function ApiNote({ api, what }: { api: Pick<ApiState<unknown>, 'data' | 'error' | 'cache'>; what: string }) {
  if (api.error && !api.data) {
    return <p className={alertCls('no', 'my-2')} role="alert">{what} could not be read: {api.error}</p>;
  }
  const c = api.cache;
  if (!c) return null;
  if (c.computing && !api.data) return null;
  if (c.computing) return <p className="note" role="status">{what}: still being computed; this is a stand-in</p>;
  const old = c.asOf ? Date.now() - c.asOf.getTime() > OLD_MS : false;
  if (!c.error && !old) return null;
  return (
    <p className="note" role="status">
      {what} as of {c.asOf ? asOfWords(c.asOf) : 'an unknown time'}{c.error ? `: the refresh failed (${c.error})` : ''}
    </p>
  );
}
