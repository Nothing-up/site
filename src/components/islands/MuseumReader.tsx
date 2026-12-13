// The museum's reader (20 November, Justin: "in the museum when opening the pieces like the Endeavour journal of James
// Cook, we should be able to open the text and read it in a kindle component that allows jumping between chapters").
//
// An exhibit with a text (thorp/museum_texts.py) opens here, at /sleeper-service/exhibits/<key>/read: the house's
// reading pane (ReadingPane.tsx, the Kindle layout, with highlights and notes), a chapter picker in its bar, and
// previous and next chapter below the page, as the book's reader has its pages. The text is a transcription or an
// edition, not the object the museum lends; the page says so, names its source and its rights. The chapter the
// reader reached is kept in this browser and in the address (?c=), and nowhere else.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import '@/styles/reading.css';
import { btnCls, crumbCls, emptyCls, selectCls } from '@/lib/ui';
import { sectionProps, useApi } from '@/lib/useApi';
import { scrollPageToTop } from '@/lib/pageScroll';
import { paragraphs } from '@/lib/prose';
import ReadingPane from '../ReadingPane';
import { Select } from '@/components/ui/select';

interface Chapter { n: number; title: string; text: string }
interface Reading {
  key: string; kind: string; title: string; author: string; editor: string; note: string; rights: string;
  source: { label: string; href: string }; chars: number; chapters: Chapter[];
}

const place = (key: string): string => `thorp.museum.read:${key}`;
function remembered(key: string): number {
  try { return Number(localStorage.getItem(place(key))) || 1; } catch { return 1; }
}
function remember(key: string, n: number): void {
  try { localStorage.setItem(place(key), String(n)); } catch { /* blocked: the address still holds it */ }
}

export default function MuseumReader({ exhibit, title, back }: { exhibit: string; title: string; back: string }) {
  const { data, error } = useApi<Reading>(`/api/museum/text?key=${encodeURIComponent(exhibit)}`, 0);
  const [n, setN] = useState(1);
  const total = data?.chapters.length ?? 0;

  // the chapter asked for in the address, else where this browser last left off
  useEffect(() => {
    if (!total) return;
    const asked = Number(new URLSearchParams(location.search).get('c'));
    const start = asked >= 1 && asked <= total ? asked : Math.min(remembered(exhibit), total);
    setN(start);
  }, [exhibit, total]);

  const go = useCallback((to: number): void => {
    if (to < 1 || to > total) return;
    setN(to);
    remember(exhibit, to);
    history.replaceState(null, '', `${location.pathname}?c=${to}`);
    scrollPageToTop();
  }, [exhibit, total]);

  const chapter = data?.chapters[n - 1];
  const paras = useMemo(() => (chapter ? paragraphs(chapter.text) : []), [chapter]);
  const prev = n > 1 ? data?.chapters[n - 2] : null;
  const next = data && n < total ? data.chapters[n] : null;

  return (
    <div {...sectionProps('museumreader')}>
      <h1>
        <a className={crumbCls('back')} href={back}>← {title}</a>{' '}
        {data?.kind === 'a companion text' ? 'A companion text' : 'The text'} <span className="q">{data ? `${data.title}, ${data.author}` : 'opening the text…'}</span>
      </h1>
      {error ? (
        <div className={emptyCls()}>The text could not be opened: {error}. Restart <span className="mono">thorp dash</span> if it was just changed.</div>
      ) : (
        <>
          <ReadingPane
            label={data?.title ?? title}
            busy={!data}
            notes={data && chapter ? { doc: `museum:${exhibit}:${chapter.n}`, where: chapter.title, title: data.title } : undefined}
            lead={<a className={btnCls('ghost')} href={back}><ArrowLeft aria-hidden="true" />{title}</a>}
            tools={
              <label className="readwhere">
                <span className="sr-only">Chapter</span>
                <Select className={selectCls('max-w-full')} value={n} onChange={(e) => go(Number(e.target.value))} disabled={!total}>
                  {data?.chapters.map((c) => <option key={c.n} value={c.n}>{c.title}</option>)}
                </Select>
              </label>
            }
          >
            {!data ? <p className="readwait">Opening the text…</p> : (
              <div className="readstage">
                {/* the text's own "CHAPTER 9. …" line is the heading when it has one; the piece is titled only when it has none */}
                {paras[0]?.kind === 'h' && /^(chapter|book|part|section)\b/i.test(paras[0].text) ? null : <h2>{chapter?.title}</h2>}
                {paras.map((p, i) => (p.kind === 'h' ? <h3 key={i}>{p.text}</h3>
                  : p.kind === 'v' ? <pre key={i}>{p.text}</pre> : <p key={i}>{p.text}</p>))}
              </div>
            )}
          </ReadingPane>
          {data ? (
            <nav className="readturn" aria-label="Turn the chapter">
              {prev ? <button type="button" className={btnCls('outline')} onClick={() => go(n - 1)}><ArrowLeft aria-hidden="true" />{prev.title}</button> : <span />}
              <span className="readcount">{n} of {total}</span>
              {next ? <button type="button" className={btnCls('outline')} onClick={() => go(n + 1)}>{next.title}<ArrowRight aria-hidden="true" /></button> : <span />}
            </nav>
          ) : null}
          {data ? (
            <p className="note">
              {data.note} {data.editor}. Rights: {data.rights}. Source: <a href={data.source.href} target="_blank" rel="noreferrer">{data.source.label}</a>.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
