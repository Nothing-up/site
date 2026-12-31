// One line for the whole page when the live readings cannot be reached (27 November, the public-launch audit's fix 1).
// The public site's islands each read the API on their own, and nineteen of them had no failure state at all: a down
// API left blank cards with no word why. lib/api.ts reports an unreachable API once (API_DOWN_EVENT) and answers from
// the build's dated copy where it has one; this strip says which happened, under the header, until a read succeeds
// or the visitor closes it. The public edition only: the dashboard has its own word for a stopped `thorp dash`.

import { useEffect, useState } from 'react';
import { API_DOWN_EVENT, type ApiDown } from '@/lib/api';
import { asOfWords } from '@/components/ApiNote';

export default function ApiStatus() {
  const [down, setDown] = useState<ApiDown | null>(null);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const waiting = (window as unknown as { __thorpApiDown?: ApiDown }).__thorpApiDown;
    if (waiting) setDown(waiting);
    const on = (e: Event) => {
      const d = (e as CustomEvent<ApiDown>).detail;
      // keep the copy's date once one is known: a later read with no copy should not hide that the numbers are dated
      setDown((prev) => (prev && prev.asOf && !d.asOf ? { ...d, asOf: prev.asOf } : d));
    };
    window.addEventListener(API_DOWN_EVENT, on);
    return () => window.removeEventListener(API_DOWN_EVENT, on);
  }, []);
  if (!down || closed) return null;
  const when = down.asOf ? new Date(down.asOf) : null;
  return (
    <div className="apistatus" role="status">
      <span>
        {when && !Number.isNaN(when.getTime())
          ? <>The live readings cannot be reached just now. The scores shown are as of <b>{asOfWords(when)}</b>.</>
          : <>The live readings cannot be reached just now, so some panels may be empty. The books, Countries &amp; Labs, and the Museum are unaffected.</>}
      </span>
      <button type="button" className="apistatus-close" aria-label="Close this notice" onClick={() => setClosed(true)}>×</button>
    </div>
  );
}
