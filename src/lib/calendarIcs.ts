// The Calendar as an .ics file (RFC 5545), for the reader's own calendar app: all-day events that do not mark them busy.
export type IcsEvent = { uid: string; title: string; start: string; end: string; place?: string; note?: string; url: string; confirmed: boolean };

const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const compact = (day: string) => day.replace(/-/g, '');

function dayAfter(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** A line may hold 75 bytes; the rest goes on lines that open with a space. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let part = '';
  for (const ch of line) {
    if (bytes.encode(part + ch).length > 75) { out.push(part); part = ' '; }
    part += ch;
  }
  return [...out, part].join('\r\n');
}

/** Whether a start or end is a day, not only a month or a year. */
export const isDay = (date: string | undefined): boolean => /^\d{4}-\d{2}-\d{2}$/.test(date || '');

export function toIcs(events: IcsEvent[], now: Date = new Date()): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nothing Up//Calendar//EN', 'X-WR-CALNAME:Nothing Up calendar'];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.start)}`, `DTEND;VALUE=DATE:${compact(dayAfter(e.end))}`, // the end day is not included
      `SUMMARY:${text(e.title)}`,
      ...(e.place ? [`LOCATION:${text(e.place)}`] : []), ...(e.note ? [`DESCRIPTION:${text(e.note)}`] : []),
      `URL:${e.url}`, `STATUS:${e.confirmed ? 'CONFIRMED' : 'TENTATIVE'}`, 'TRANSP:TRANSPARENT', 'END:VEVENT',
    );
  }
  return `${[...lines, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
