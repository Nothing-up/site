// The museum's reader (20 November, Justin: "in the museum when opening the pieces like the Endeavour journal of James
// Cook, we should be able to open the text and read it in a kindle component that allows jumping between chapters";
// 23 December: "All the items in the musuem should be able to be read in the kindle style and/or sent to a users kindle").
//
// Every exhibit opens here, at /library/museum/exhibits/<key>/read: the house's reading pane (ReadingPane.tsx, the
// Kindle layout, with highlights and notes), a chapter picker in its bar, and previous and next chapter below the page.
// The first chapter is the museum's guide, ready at once. Where the Library holds a free text that belongs with the
// exhibit its chapters follow (lib/museumReading.ts); it is a transcription, a translation or a companion, never the
// object, and the page says which. The chapter the reader reached is kept in this browser and in the address (?c=).

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import '@/styles/reading.css';
import { btnCls, crumbCls, selectCls } from '@/lib/ui';
import { sectionProps } from '@/lib/useApi';
import { scrollPageToTop } from '@/lib/pageScroll';
import { bookChapters, bookOf, guide, loadBook, type GuideBlock, type ReadChapter, type ReadingExhibit, type ReadingLender, type ReadingWing } from '@/lib/museumReading';
import ReadingPane from '../ReadingPane';
import MuseumKindle from './MuseumKindle';
import { Select } from '@/components/ui/select';

const place = (key: string): string => `thorp.museum.read:${key}`;
function remembered(key: string): number {
  try { return Number(localStorage.getItem(place(key))) || 1; } catch { return 1; }
}
function remember(key: string, n: number): void {
  try { localStorage.setItem(place(key), String(n)); } catch { /* blocked: the address still holds it */ }
}

function View({ b }: { b: GuideBlock }) {
  switch (b.kind) {
    case 'h': case 'h3': return <h3>{b.text}</h3>;
    case 'v': return <p className="verse">{b.text}</p>;
    case 'm': case 'code': return <pre>{b.text}</pre>;
    case 'hr': return <hr />;
    case 'by': return <p><i>{b.text}</i></p>;
    case 'link': return <p><a href={b.href} target="_blank" rel="noreferrer">{b.text}</a></p>;
    default: return <p>{b.text}</p>;
  }
}

export default function MuseumReader({ exhibit: e, lenders, wings, back }: { exhibit: ReadingExhibit; lenders: ReadingLender[]; wings: ReadingWing[]; back: string }) {
  const book = bookOf(e.key);
  const [rest, setRest] = useState<ReadChapter[] | null>(book ? null : []);
  const [rights, setRights] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(1);
  const chapters = useMemo(() => [guide(e, lenders, wings), ...(rest ?? [])], [e, lenders, wings, rest]);
  const total = chapters.length;

  const fetchText = useCallback((): (() => void) => {
    let gone = false;
    if (book) {
      setError(null);
      loadBook(book.id).then((b) => { if (!gone) { setRights(b.rights); setRest(bookChapters(b)); } })
        .catch((err: unknown) => { if (!gone) setError(err instanceof Error ? err.message : String(err)); });
    }
    return () => { gone = true; };
  }, [book]);
  useEffect(() => fetchText(), [fetchText]);

  // the chapter asked for in the address, else where this browser last left off, once the text is here
  useEffect(() => {
    if (!rest) return;
    const count = rest.length + 1;
    const asked = Number(new URLSearchParams(location.search).get('c'));
    setN(asked >= 1 && asked <= count ? asked : Math.min(remembered(e.key), count));
  }, [e.key, rest]);

  const go = useCallback((to: number): void => {
    if (to < 1 || to > total) return;
    setN(to);
    remember(e.key, to);
    history.replaceState(null, '', `${location.pathname}?c=${to}`);
    scrollPageToTop();
  }, [e.key, total]);

  const chapter = chapters[Math.min(n, total) - 1];
  const prev = n > 1 ? chapters[n - 2] : null;
  const next = n < total ? chapters[n] : null;

  return (
    <div {...sectionProps('museumreader')}>
      <h1>
        <a className={crumbCls('back')} href={back}>← {e.title}</a>{' '}
        Read <span className="q">{book ? `the museum’s guide, then ${book.title}` : 'the museum’s guide to this exhibit'}</span>
      </h1>
      <ReadingPane
        label={e.title}
        fullscreen
        notes={{ doc: `museum:${e.key}:${n === 1 ? 'guide' : n - 1}`, where: chapter.title, title: e.title }}
        tools={
          <>
            {total > 1 ? (
              <label className="readwhere">
                <span className="sr-only">Chapter</span>
                <Select className={selectCls('max-w-full')} value={n} onChange={(ev) => go(Number(ev.target.value))}>
                  {chapters.map((c, i) => <option key={i} value={i + 1}>{c.title}</option>)}
                </Select>
              </label>
            ) : null}
            <MuseumKindle e={e} lenders={lenders} wings={wings} ghost />
          </>
        }
      >
        <div className="readstage" key={n}>
          <h2>{n === 1 ? e.title : chapter.title}</h2>
          {chapter.blocks.map((b, i) => <View key={i} b={b} />)}
        </div>
      </ReadingPane>
      {book && !rest ? (
        <p className="note" role="status">
          {error ? <>{book.title} could not be opened: {error}. <button type="button" className={btnCls('outline')} onClick={() => fetchText()}>Try again</button></> : <>Fetching {book.title} from the Library…</>}
        </p>
      ) : null}
      {total > 1 ? (
        <nav className="readturn" aria-label="Turn the chapter">
          {prev ? <button type="button" className={btnCls('outline')} onClick={() => go(n - 1)}><ArrowLeft aria-hidden="true" />{prev.title}</button> : <span />}
          <span className="readcount">{n} of {total}</span>
          {next ? <button type="button" className={btnCls('outline')} onClick={() => go(n + 1)}>{next.title}<ArrowRight aria-hidden="true" /></button> : <span />}
        </nav>
      ) : null}
      <p className="note">
        The guide is the museum’s own text, not the object.
        {book ? <> {book.title}, by {book.author}, comes from the Library. {book.about}{rights ? ` Rights: ${rights}.` : ''}</> : ' The Library holds no free text of this exhibit.'}
      </p>
    </div>
  );
}
