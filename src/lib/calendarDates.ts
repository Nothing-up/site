// The Calendar's dates (src/components/islands/ReachCalendar.tsx). A start or end is a day (2027-03-18), a month
// (2027-05) or a year (2027), as far as the organiser has said.
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** An event's dates as a reader would write them: "18–19 March 2027", "30 April – 2 May 2027", "June–July 2027". */
export function whenLabel(start: string, end: string = start): string {
  const [y, m, d] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (!m) return String(y);
  if (!d) return em && em !== m && ey === y ? `${MONTH[m - 1]}–${MONTH[em - 1]} ${y}` : `${MONTH[m - 1]} ${y}`;
  if (!ed || end === start) return `${d} ${MONTH[m - 1]} ${y}`;
  if (ey !== y) return `${d} ${MONTH[m - 1]} ${y} – ${ed} ${MONTH[em - 1]} ${ey}`;
  return em === m ? `${d}–${ed} ${MONTH[m - 1]} ${y}` : `${d} ${MONTH[m - 1]} – ${ed} ${MONTH[em - 1]} ${y}`;
}

/** Whether an event's last possible day is before today; a month or a year passes only when all of it has. */
export function isPast(end: string, today: string): boolean {
  if (!today) return false;
  const [y, m = 12, d = 31] = end.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  return y * 10000 + m * 100 + d < ty * 10000 + tm * 100 + td;
}

/** Today on the reader's own clock, as 2027-03-18. */
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
