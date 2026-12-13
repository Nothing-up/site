// The decision book in the UI (18 November, Justin: "all decisions.md should be in postgres … and they
// should be the decisions that back policy in the liberty machine").
//
// The record used to be a markdown file at the repository root; s5.decisions is the record now, and this is
// its page. The list is Postgres full-text search (thorp/decisions.py via /api/decisions), so a word finds a
// decision across all 500-odd of them; the selected one is /api/decisions/{slug}. A decision names its address
// in `slug`, and the page keeps it in the query string (`/decisions?slug=…`) so a policy line in Governance
// can point straight at the decision behind it.
//
// The body is rendered by the chat's whitelist renderer (lib/richtext): a decision is markdown, and it is
// written by us, but one renderer for both keeps a stray tag in a body from becoming a script on the page.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from '@/lib/useApi';
import RichText from '@/lib/richtext';

interface Entry {
  ordinal: number;
  slug: string;
  title: string;
  body: string;
  policy_key?: string | null;
}
interface Page {
  book: { title: string; intro: string; updated_at: string | null };
  count: number;
  entries: Entry[];
}

const PER_PAGE = 20;
const S5 = '/ends-of-invention/liberty-machine/policy';

const slugOf = (): string | null =>
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('slug');

/** The head of a title, without the parenthesised date-and-words: the list reads as names, the pane as the record. */
const head = (title: string): string => title.split(' (')[0];

import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Decisions() {
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [offset, setOffset] = useState(0);
  const [slug, setSlug] = useState<string | null>(null);

  // a search settles before it is asked: 250 ms of typing is one request, not one a letter
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQ(typed.trim());
      setOffset(0);
    }, 250);
    return () => window.clearTimeout(t);
  }, [typed]);

  useEffect(() => {
    setSlug(slugOf());
    const onPop = () => setSlug(slugOf());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const page = useApi<Page>(`/api/decisions?q=${encodeURIComponent(q)}&limit=${PER_PAGE}&offset=${offset}`, 0);
  const one = useApi<Entry>(slug ? `/api/decisions/${encodeURIComponent(slug)}` : null, 0);

  const pick = useCallback((s: string) => {
    setSlug(s);
    const u = new URL(window.location.href);
    u.searchParams.set('slug', s);
    window.history.pushState({}, '', u);
  }, []);

  const d = page.data;
  const entries = useMemo(() => d?.entries ?? [], [d]);
  const count = d?.count ?? 0;
  const shown = entries.length;
  const from = count && shown ? offset + 1 : 0;
  const to = offset + shown;
  const more = to < count;

  return (
    <div className="decisions">
      <div className="decbar">
        <input
          className="decsearch"
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={d?.book?.intro ? 'search the book' : 'search'}
          aria-label="search the decision book"
        />
        <span className="s">
          {d ? `${count.toLocaleString()} decision${count === 1 ? '' : 's'}${q ? ` matching “${q}”` : ''}` : page.error || 'reading the book…'}
          {d?.book?.updated_at ? ` · last written ${String(d.book.updated_at).slice(0, 10)}` : ''}
        </span>
      </div>

      {page.error ? <p className="warn">{page.error}</p> : null}

      <div className="deccols">
        <ol className="declist" start={from}>
          {entries.map((e) => (
            <li key={e.slug} className={e.slug === slug ? 'on' : ''}>
              <a
                href={`/decisions?slug=${encodeURIComponent(e.slug)}`}
                onClick={(ev) => {
                  if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
                  ev.preventDefault();
                  pick(e.slug);
                }}
              >
                <span className="decn">{e.ordinal}</span> {head(e.title)}
                {e.policy_key ? <span className="decpol">{e.policy_key}</span> : null}
              </a>
            </li>
          ))}
          {!entries.length && !page.error ? <li className="s">{page.loading ? 'reading…' : 'no decision matches'}</li> : null}
        </ol>

        <article className="decpane">
          {!slug ? (
            <p className="s">Pick a decision on the left, or search the book. A decision names the policy it backs where it has one.</p>
          ) : one.error ? (
            <p className="warn">{one.error}</p>
          ) : !one.data ? (
            <p className="s">reading…</p>
          ) : (
            <>
              <h2>{head(one.data.title)}</h2>
              <p className="decmeta">
                decision {one.data.ordinal}
                {one.data.title.includes(' (') ? ` · ${one.data.title.slice(one.data.title.indexOf(' (') + 2).replace(/\)$/, '')}` : ''}
                {one.data.policy_key ? (
                  <>
                    {' · backs '}
                    <a href={S5}>{one.data.policy_key}</a>
                  </>
                ) : null}
              </p>
              <RichText text={one.data.body} />
            </>
          )}
        </article>
      </div>

      <div className="decnav">
        <button type="button" className="consolbtn" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PER_PAGE))}>
          ← earlier
        </button>
        <span className="s">
          {count ? `${from.toLocaleString()}–${to.toLocaleString()} of ${count.toLocaleString()}` : ''}
        </span>
        <button type="button" className="consolbtn" disabled={!more} onClick={() => setOffset(offset + PER_PAGE)}>
          later →
        </button>
      </div>
    </div>
  );
}

export default withErrorBoundary(Decisions, 'Decisions');
