// The Library's wings (21 November): a card for each — on evil, on character, Australian, and the records the 7m attempts —
// with its plate (22 November), what each holds and how much of it is on the shelves. A card opens the wing at /library/wings/<key>.
// Since 27 November they are a section under the page's one heading (LibraryPlan.tsx holds the h1 and the way back),
// after the wings the ships read.
import '@/styles/wings.css';
import { useApi } from '@/lib/useApi';
import { artSrc } from '@/scripts/views/helpers';

interface WingCard {
  key: string; name: string; line: string; rooms: number; entries: number;
  counts: Record<string, number>; shelved_chars: number;
}

const words = (chars: number): string => {
  const w = chars / 5.7;
  return w >= 1e9 ? `${(w / 1e9).toFixed(1)} billion` : w >= 1e6 ? `${Math.round(w / 1e6)} million` : `${Math.round(w / 1e3)} thousand`;
};

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Wings() {
  const api = useApi<{ wings: WingCard[] }>('/api/wings', 300000);
  if (api.error) return (
    <section className="wings">
      <div className="lull wreck" role="alert"><i className="rose" aria-hidden="true" /><b>The wings could not be read</b><span>{api.error}</span></div>
    </section>
  );
  if (!api.data) return (
    <section className="wings">
      <div className="lull"><i className="rose" aria-hidden="true" /><b>Opening the wings</b><span className="seam" role="status" aria-label="Loading the wings" /></div>
    </section>
  );
  return (
    <section className="wings wings-byq" aria-labelledby="wings-byq-h">
      <header className="wing-head">
        <h2 id="wings-byq-h" className="inscribed">Wings by question</h2>
        <p className="wing-line">
          A wing reads the Library from one question, in rooms. It holds nothing of its own: every entry is a book in
          the register, a shelf, a source the catalogue names, or a work catalogued without its text, and each says which.
        </p>
      </header>
      <div className="wing-cards" role="list">
        {api.data.wings.map((w) => (
          <a key={w.key} className="wing-card bay field" href={`/library/wings/${w.key === 'character' ? 'on-character' : w.key}`} role="listitem">
            {/* the wing's plate (22 November: wing-<key>, drawn by generate_art.py); a wing without one shows none */}
            <div className="wing-plate">
              <img src={artSrc(`wing-${w.key}`)} alt="" width={1024} height={576} loading="lazy" decoding="async" onError={(e) => e.currentTarget.parentElement?.remove()} />
            </div>
            <h3 className="inscribed">{w.name}</h3>
            <p>{w.line}</p>
            <div className="wing-cardfacts">
              <span><b>{w.rooms}</b> rooms</span>
              <span><b>{w.entries}</b> entries</span>
              <span><b>{w.counts.shelved || 0}</b> shelved</span>
              <span>about <b>{words(w.shelved_chars)}</b> words</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

export default withErrorBoundary(Wings, 'Wings');
