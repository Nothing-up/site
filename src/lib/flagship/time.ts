/**
 * Local clock formatting for `browser.time` (extracted from legacy `src/lib/tiny/library.ts`).
 * Output matches `Sunday 22 November 2026, 06:53, Australia/Brisbane (UTC+10:00)`.
 */

export const ZONE = 'Australia/Brisbane';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function renderTime(nowMs: number, zone: string = ZONE): string {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(new Date(nowMs))) p[x.type] = x.value;
  const hour = Number(p.hour) % 24;
  const wall = Date.UTC(
    Number(p.year),
    MONTHS.indexOf(p.month),
    Number(p.day),
    hour,
    Number(p.minute),
    Number(p.second),
  );
  const off = Math.round((wall - Math.floor(nowMs / 1000) * 1000) / 60000);
  const a = Math.abs(off);
  const zoneOff = `${off < 0 ? '-' : '+'}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
  const hh = String(hour).padStart(2, '0');
  return `${p.weekday} ${Number(p.day)} ${p.month} ${p.year}, ${hh}:${p.minute}, ${zone} (UTC${zoneOff})`;
}
