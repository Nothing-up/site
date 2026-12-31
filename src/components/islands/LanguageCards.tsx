// The Library's language cards (20 November, Justin: "cards for each language ... in the style used in the homepage, but
// metrics on the cards for the content we have per language. Break it down into pretraining vs posttraining, reasoning
// vs tool calling vs chat and instructions"). Each card is the home page's card: a numbered heading, a plate and a
// ledger, here of what the library holds in that language by what it is for (LibraryLanguage.tsx, `stageOf`). The whole
// card opens the language's own page.
//
// 27 November: the plate is a slim banner (none on a phone) and a ledger shows only what the language has; a language
// with no post-training text says so in one line instead of "none yet" three times.

import { ArrowRight } from 'lucide-react';
import '@/styles/home.css';
import '@/styles/cardledger.css';
import { big } from '@/lib/format';
import { docs } from './SourceCards';
import { InstrumentPlate } from '@/components/InstrumentPlate';
import { useApi } from '@/lib/useApi';
import { STAGES, languageHref, languageName, languageStages, languageStats, type Stage } from './LibraryLanguage';
import type { LanguageStat, ShelfBook, StageCount } from '@/lib/libraryStats';
import { Tip } from '@/components/ui/tooltip';

const num = (i: number): string => String(i + 1).padStart(2, '0');

/** The cards' source: the build's digest (`language_stats`, `language_stages`: no book rows needed, 27 November) or, on
 *  a page that already holds the whole catalogue, the rows themselves. */
interface CardSource {
  languages: Record<string, string>;
  books?: ShelfBook[] | null;
  language_stats?: LanguageStat[];
  language_stages?: Record<string, StageCount>;
}

export default function LanguageCards({ br, onOpen }: { br: CardSource; onOpen: (href: string) => void }) {
  const stats = br.language_stats ?? languageStats(br);
  const stages = br.language_stages ? new Map(Object.entries(br.language_stages)) : languageStages(br);
  // a wing that names a language the library does not hold yet is that language's plan: it appears as a card,
  // marked not gathered, opening the wing where the works are listed (22 November: the Xhosa wing, the Tsotsi
  // class's first task)
  const wings = useApi<{ wings: { key: string; name: string; language?: string; line: string; counts: Record<string, number>; entries: number }[] }>('/api/wings', 300000);
  const held = new Set(stats.map((l) => l.code));
  const planned = (wings.data?.wings || [])
    .filter((w) => w.language && !held.has(w.language))
    .map((w) => ({
      code: w.language as string,
      name: br.languages[w.language as string] || w.name.replace(/^The /, '').replace(/ wing$/, ''),
      wing: `/library/${w.key}`,
      line: w.line,
      entries: w.entries,
    }));
  const row = (code: string, k: Stage) => {
    const c = stages.get(code)![k];
    const info = STAGES.find((s) => s.key === k)!;
    return (
      <div className={`cardrow${c.books ? '' : ' none'}`} key={k} title={info.about}>
        <b>{info.name}</b>
        <span className="lead" aria-hidden="true" />
        <span className="val">{c.books ? <>{docs(c.books)} · {big(c.words)} <i>words</i></> : 'none yet'}</span>
      </div>
    );
  };
  return (
    <div className="langcards">
      {stats.map((l, i) => (
        <article key={l.code} className="homecard bay field langcard" data-lang={l.code}>
          <a
            className="cardface front"
            href={languageHref(l.code)}
            onClick={(e) => {
              if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onOpen(languageHref(l.code));
            }}
          >
            <div className="homehead">
              <h2><span className="platenum" aria-hidden="true">{num(i)}</span>{languageName(l.code, br.languages)} <span className="langcode">{l.code}</span></h2>
              <span className="flipmark" aria-hidden="true"><ArrowRight /></span>
            </div>
            <div className="homeplate langplate">
              <InstrumentPlate
                className="homeart"
                variant="language"
                seed={`language-${l.code}`}
                kicker="CORPUS · LANG"
                code={l.code.toUpperCase()}
                title={languageName(l.code, br.languages)}
              />
            </div>
            <div className="homebody">
              <p className="langsum">
                {docs(l.books)} · {big(l.words)} words
              </p>
              <div className="cardledger">
                {row(l.code, 'pretrain')}
                {(() => {
                  const post = (['reasoning', 'tools', 'chat'] as Stage[]).filter((k) => stages.get(l.code)![k].books);
                  return post.length ? (
                    <>
                      <div className="cardsub">Post-training</div>
                      {post.map((k) => row(l.code, k))}
                    </>
                  ) : <div className="cardsub cardnone">No post-training text yet</div>;
                })()}
              </div>
            </div>
          </a>
        </article>
      ))}
      {planned.map((p, i) => (
        <article key={p.code} className="homecard bay field langcard langcard-planned" data-lang={p.code}>
          <Tip label={p.line}><a className="cardface front" href={p.wing}>
            <div className="homehead">
              <h2><span className="platenum" aria-hidden="true">{num(stats.length + i)}</span>{p.name} <span className="langcode">{p.code}</span></h2>
              <span className="flipmark" aria-hidden="true"><ArrowRight /></span>
            </div>
            <div className="homeplate langplate">
              <InstrumentPlate
                className="homeart"
                variant="language"
                seed={`language-${p.code}`}
                kicker="CORPUS · PLANNED"
                code={p.code.toUpperCase()}
                title={p.name}
              />
            </div>
            <div className="homebody">
              <p className="langsum">planned · none fetched yet</p>
              <p className="langsum s">{p.entries} works catalogued in the wing · open it →</p>
            </div>
          </a></Tip>
        </article>
      ))}
    </div>
  );
}
