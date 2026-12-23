// What a Library page says when a read fails, and the way to ask again (23 December 2026, the Library audit's finding 9:
// the page used to show "404 Not Found" and stop there). `withRetry` mounts the page afresh, so every read on it is asked
// again and nothing half-read is kept.
import { useState, type ComponentType } from 'react';

export function LibraryTrouble({ what, error, asOf, onRetry }: {
  /** what could not be read, as the start of a sentence: "The Library" */
  what: string; error: string;
  /** when the figures still on the page were taken, if the build's copy is standing in */
  asOf?: string;
  onRetry: () => void;
}) {
  const when = asOf ? new Date(asOf) : null;
  const dated = when && !Number.isNaN(when.getTime())
    ? when.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Brisbane' }) : null;
  return (
    <div className="lull wreck lr-trouble" role="alert">
      <b>{what} could not be read just now</b>
      <span>{dated ? `The figures below are from ${dated}. ` : ''}The records may be busy or restarting. <span className="lr-trouble-why">({error})</span></span>
      <button type="button" className="lr-more" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function withRetry<P extends { onRetry: () => void }>(Page: ComponentType<P>): ComponentType<Omit<P, 'onRetry'>> {
  return function Retrying(props: Omit<P, 'onRetry'>) {
    const [attempt, setAttempt] = useState(0);
    const all = { ...props, onRetry: () => setAttempt((n) => n + 1) } as P;
    return <Page key={attempt} {...all} />;
  };
}
