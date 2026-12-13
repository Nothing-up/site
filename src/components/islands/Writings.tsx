// Writings (/writings): essays on the open factory, provenance, identity and the guard, read in place
// on the shared ReadingPane surface. Standalone page (retired from the Information Network on 13 December).

import { useEffect } from 'react';
import writings from '@/data/writings.json';
import '@/styles/reading.css';
import '@/styles/writings.css';
import ReadingPane from '../ReadingPane';
import { Tip } from '@/components/ui/tooltip';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

interface Chapter { n: string; title: string; paragraphs: string[] }
interface Writing {
  key: string;
  title: string;
  subtitle: string;
  byline: string;
  dateline: string;
  note: string;
  noteLinks?: { label: string; href: string }[];
  chapters: Chapter[];
}

const WRITINGS = (writings as unknown as { writings: Writing[] }).writings;

function Writings() {
  useEffect(() => {
    const h = window.location.hash;
    if (h.startsWith('#essay-')) {
      const el = document.getElementById(h.slice(1));
      if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
    }
  }, []);

  return (
    <div className="section active" id="writings">
      <h1>
        Writings{' '}
        <span className="q">essays, after the manner of the old wits, on the open factory, provenance, identity and the guard</span>
      </h1>

      {!WRITINGS.length ? (
        <p className="note labnote">no writing is published yet.</p>
      ) : (
        <div className="writings">
          <nav className="writingsindex" aria-label="the writings">
            <p className="writingscount">
              {WRITINGS.length} essays on truth, provenance, and building models in the open. Pick one and the page
              reads it in place; each opens on its own address with <span className="writingshash">#essay-…</span>.
            </p>
            <ol>
              {WRITINGS.map((w, i) => (
                <li key={w.key}>
                  <Tip label={`read ${w.title}`}><a href={`#essay-${w.key}`} className="writingsrow">
                    <span className="writingsnum">{String(i + 1).padStart(2, '0')}</span>
                    <span className="writingsmeta">
                      <span className="writingstitle">{w.title}</span>
                      <span className="writingssub">{w.subtitle}</span>
                      <span className="writingsdate">{w.dateline}</span>
                    </span>
                    <span className="writingsgo">read →</span>
                  </a></Tip>
                </li>
              ))}
            </ol>
          </nav>

          <ReadingPane title="Writings" notes={{ doc: 'writings', where: 'the writings', title: 'Nothing Up writings' }}>
            {WRITINGS.map((w) => (
              <article key={w.key} className="essay reading" aria-labelledby={`essay-${w.key}`}>
                <header className="essayhead">
                  <div className="essaykicker">{w.byline}</div>
                  <h2 id={`essay-${w.key}`}>{w.title}</h2>
                  <p className="essaysub">{w.subtitle}</p>
                  <p className="essaydate">{w.dateline}</p>
                </header>
                <aside className="essaynote">
                  <b>In plain words.</b> {w.note}
                  {w.noteLinks && w.noteLinks.length ? (
                    <span className="essaynotelinks">
                      {w.noteLinks.map((l) => (
                        <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label} →</a>
                      ))}
                    </span>
                  ) : null}
                </aside>
                {w.chapters.map((c) => (
                  <section key={c.n} className="essaychapter">
                    <h3><span className="essaynum">{c.n}</span> {c.title}</h3>
                    {c.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
                  </section>
                ))}
              </article>
            ))}
          </ReadingPane>
        </div>
      )}
    </div>
  );
}

export default withErrorBoundary(Writings, 'Writings');
