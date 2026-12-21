// The books and corpus provenance a passport includes (20 November, extended 21 December for per-stage Postgres corpus builds).
// /library/passport?run=<run>&stage=<stage>: legacy book-list stages resolve library ids against `/api/library_browse`;
// corpus-build stages display auditable Postgres `library.corpus_builds` + `library.corpus_build_sources` provenance directly.

import { useEffect, useMemo, useState } from 'react';
import { big, safeHref, sizeName } from '@/lib/format';
import { cardCls, emptyCls, selectCls } from '@/lib/ui';
import { sourceName } from '@/lib/sources';
import { useApi } from '@/lib/useApi';
import type { BrowseShape, ShelfBook } from './LibraryLanguage';
import { Select } from '@/components/ui/select';

export interface CorpusBuildEntry {
  id: string;
  name: string;
  kind?: string;
  asset_uri?: string | null;
  manifest_uri?: string | null;
  sha256?: string | null;
  tokens?: number | null;
  documents?: number | null;
  mix_weight?: number;
}

export interface CorpusSourceEntry {
  build_id: string;
  build_name?: string;
  mix_weight?: number;
  source_key: string;
  label?: string;
  share: number;
  effective_share: number;
  wing?: string | null;
  licence?: string | null;
  tokens?: number | null;
  documents?: number | null;
  source_url?: string | null;
  notes?: string | null;
}

export interface StageBooks {
  name: string;
  recipe: string | null;
  passes: number | null;
  declared_books: number | null;
  ids: string[];
  tokens?: number | null;
  kind?: string | null;
  stage_run_id?: string | null;
  stage_run_name?: string | null;
  corpus_builds?: CorpusBuildEntry[];
  corpus_sources?: CorpusSourceEntry[];
}

export interface PassportBooksData {
  run_id: string;
  name: string;
  ship: string | null;
  corpus_version: string | null;
  stages: StageBooks[];
}

const cut = (s: string | null | undefined, n: number): string => {
  const v = String(s ?? '');
  return v.length > n ? v.slice(0, n - 1) + '…' : v;
};
const openInReader = async (id: string): Promise<void> => {
  const { openBook } = await import('@/lib/reader');
  await openBook(id);
};
const tally = (rows: ShelfBook[], at: 3 | 4 | 5): [string, number][] => {
  const m = new Map<string, number>();
  for (const b of rows) { const k = b[at] || '—'; m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

function downloadStageJson(runId: string, stage: StageBooks): void {
  const slug = stage.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'stage';
  const blob = new Blob([JSON.stringify(stage, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${runId.slice(0, 12)}-${slug}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

type CorpusSort = 'effective_share' | 'tokens' | 'documents' | 'label';

function CorpusStageAudit({ runId, stage }: { runId: string; stage: StageBooks }) {
  const [wingFilter, setWingFilter] = useState('');
  const [licenceFilter, setLicenceFilter] = useState('');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<CorpusSort>('effective_share');

  const sources = stage.corpus_sources || [];
  const builds = stage.corpus_builds || [];

  const wings = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sources) {
      const k = s.wing || 'unspecified';
      m.set(k, (m.get(k) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [sources]);

  const licences = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sources) {
      const k = s.licence || 'unprovenanced';
      m.set(k, (m.get(k) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [sources]);

  const totalTokens = useMemo(() => {
    if (stage.tokens != null) return stage.tokens;
    const sum = sources.reduce((acc, s) => acc + (s.tokens || 0), 0);
    return sum > 0 ? sum : null;
  }, [stage.tokens, sources]);

  const totalDocs = useMemo(() => {
    if (stage.declared_books && stage.declared_books > 0) return stage.declared_books;
    const sum = sources.reduce((acc, s) => acc + (s.documents || 0), 0);
    return sum > 0 ? sum : null;
  }, [stage.declared_books, sources]);

  const filtered = useMemo(() => {
    const f = query.trim().toLowerCase();
    const xs = sources.filter((s) => {
      if (wingFilter && (s.wing || 'unspecified') !== wingFilter) return false;
      if (licenceFilter && (s.licence || 'unprovenanced') !== licenceFilter) return false;
      if (f) {
        const hay = `${s.label || ''} ${s.source_key} ${s.build_name || ''} ${s.build_id} ${s.licence || ''} ${s.wing || ''} ${s.notes || ''}`.toLowerCase();
        if (!hay.includes(f)) return false;
      }
      return true;
    });
    xs.sort((a, b) => {
      if (sortBy === 'label') return (a.label || a.source_key).localeCompare(b.label || b.source_key);
      if (sortBy === 'tokens') return (b.tokens ?? -1) - (a.tokens ?? -1);
      if (sortBy === 'documents') return (b.documents ?? -1) - (a.documents ?? -1);
      return (b.effective_share || 0) - (a.effective_share || 0);
    });
    return xs;
  }, [sources, wingFilter, licenceFilter, query, sortBy]);

  return (
    <div className="cb-audit">
      <div className="bsummary">
        {stage.kind ? <span className="selchip on">{stage.kind}</span> : null}{' '}
        <b>{sources.length.toLocaleString()}</b> sources
        {totalTokens != null ? <> · <b>{big(totalTokens)}</b> tokens</> : null}
        {totalDocs != null ? <> · <b>{totalDocs.toLocaleString()}</b> documents</> : null}
        {stage.stage_run_id ? (
          <> · <a href={`/voyage?run=${encodeURIComponent(stage.stage_run_id)}`}>voyage {stage.stage_run_id.slice(0, 12)} →</a></>
        ) : null}
        {' · '}
        <button type="button" className="selchip" onClick={() => downloadStageJson(runId, stage)}>
          Download stage JSON
        </button>
      </div>

      {builds.length ? (
        <div className="bhand" aria-label="Corpus builds in this stage">
          {builds.map((b) => (
            <div key={b.id} className="selchip" style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.15rem', padding: '0.45rem 0.7rem' }}>
              <span>
                <b>{b.name}</b> <span className="mono s">({b.id})</span>
                {b.mix_weight != null ? <> · mix {(b.mix_weight * 100).toFixed(b.mix_weight === 1 ? 0 : 1)}%</> : null}
              </span>
              <span className="s mono" style={{ fontSize: '0.78em' }}>
                {b.asset_uri || '—'} · sha256: {b.sha256 ? `${b.sha256.slice(0, 12)}…` : 'unstamped'}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="selchips" role="group" aria-label="Filter by wing">
        {wings.map(([k, n]) => (
          <button
            key={`w-${k}`}
            type="button"
            className={`selchip${wingFilter === k ? ' on' : ''}`}
            aria-pressed={wingFilter === k}
            onClick={() => setWingFilter(wingFilter === k ? '' : k)}
            title="Filter by wing"
          >
            wing: {k} · {n}
          </button>
        ))}
      </div>
      <div className="selchips" role="group" aria-label="Filter by licence">
        {licences.map(([k, n]) => (
          <button
            key={`l-${k}`}
            type="button"
            className={`selchip${licenceFilter === k ? ' on' : ''}`}
            aria-pressed={licenceFilter === k}
            onClick={() => setLicenceFilter(licenceFilter === k ? '' : k)}
            title="Filter by licence"
          >
            licence: {k} · {n}
          </button>
        ))}
      </div>

      <div className="k mt">
        Content sources{' '}
        <span className="s">
          sorted by{' '}
          <Select className={selectCls('')} value={sortBy} onChange={(e) => setSortBy(e.target.value as CorpusSort)}>
            <option value="effective_share">effective share</option>
            <option value="tokens">tokens</option>
            <option value="documents">documents</option>
            <option value="label">label</option>
          </Select>{' '}
          ·{' '}
        </span>
        <input
          type="search"
          placeholder="find a source, build or licence"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="find a source in this stage"
        />
      </div>

      <div className="scroll">
        <table className="selbooks">
          <thead>
            <tr>
              <th>source</th>
              <th>corpus build</th>
              <th>wing</th>
              <th>licence</th>
              <th>share (%)</th>
              <th>tokens</th>
              <th>documents</th>
              <th>audit notes</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => {
              const href = safeHref(s.source_url);
              const label = s.label || s.source_key;
              return (
                <tr key={`${s.build_id}:${s.source_key}`}>
                  <td>
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer">{label}</a> : label}{' '}
                    <span className="s mono">{s.source_key}</span>
                  </td>
                  <td title={s.build_id}>{s.build_name || s.build_id}</td>
                  <td>{s.wing || '—'}</td>
                  <td>{s.licence || 'unprovenanced'}</td>
                  <td title={s.mix_weight != null && s.mix_weight !== 1 ? `base share ${(s.share * 100).toFixed(2)}% × mix ${(s.mix_weight * 100).toFixed(1)}%` : undefined}>
                    {(s.effective_share * 100).toFixed(2)}%
                  </td>
                  <td>{s.tokens != null ? big(s.tokens) : '—'}</td>
                  <td>{s.documents != null ? s.documents.toLocaleString() : '—'}</td>
                  <td>{s.notes || '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!filtered.length ? <div className={emptyCls()}>no sources match the current filters.</div> : null}
    </div>
  );
}

export default function PassportBooks({ br, error }: { br: BrowseShape | null; error: string | null }) {
  // the address is read in the browser, and again when the reader goes back through the stages
  const [search, setSearch] = useState(typeof window === 'undefined' ? '' : window.location.search);
  useEffect(() => {
    const read = (): void => setSearch(window.location.search);
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const q = useMemo(() => new URLSearchParams(search), [search]);
  const run = q.get('run') || '';
  const api = useApi<PassportBooksData>(run ? `/api/passport_books?run=${encodeURIComponent(run)}` : null, 0);
  const [find, setFind] = useState('');
  const [sort, setSort] = useState<'words' | 'title' | 'year'>('words');
  const [more, setMore] = useState(200);

  const byId = useMemo(() => new Map((br?.books || []).map((b) => [b[0], b] as const)), [br]);
  const stages = api.data?.stages || [];
  const hasCorpusBuilds = useMemo(
    () => stages.some((s) => (s.corpus_sources && s.corpus_sources.length > 0) || (s.corpus_builds && s.corpus_builds.length > 0)),
    [stages],
  );
  const stage = stages.find((s) => s.name === q.get('stage')) || stages[0] || null;
  const stageHasCorpus = !!(stage?.corpus_sources && stage.corpus_sources.length > 0);
  const pick = (name: string): void => {
    const next = new URLSearchParams(search);
    next.set('stage', name);
    history.replaceState(null, '', `${location.pathname}?${next}`);
    setSearch(`?${next}`);
    setMore(200);
  };

  const { rows, missing } = useMemo(() => {
    const got: ShelfBook[] = [];
    let gone = 0;
    for (const id of stage?.ids || []) { const b = byId.get(id); if (b) got.push(b); else gone += 1; }
    return { rows: got, missing: gone };
  }, [stage, byId]);
  const words = useMemo(() => rows.reduce((n, b) => n + (b[10] || 0), 0), [rows]);
  const shown = useMemo(() => {
    const f = find.trim().toLowerCase();
    const xs = f ? rows.filter((b) => `${b[1]} ${b[2]}`.toLowerCase().includes(f)) : [...rows];
    xs.sort((a, b) => sort === 'words' ? (b[10] || 0) - (a[10] || 0) : sort === 'year' ? (a[7] ?? 9999) - (b[7] ?? 9999) : a[1].localeCompare(b[1]));
    return xs;
  }, [rows, find, sort]);

  const preset = (api.data?.name || '').split('@')[0];
  const why = api.error || (!hasCorpusBuilds ? error : null);
  return (
    <section className={cardCls(false, 'panel')} id="passport-books">
      {!run ? <div className={emptyCls()}>no passport named: open a passport’s books from the passport on a ship page.</div>
        : why ? <div className={emptyCls()}>the passport’s books could not be read: {why}</div>
        : !api.data || (!hasCorpusBuilds && !br) ? <div className={emptyCls()}>reading the passport…</div>
        : (
          <>
            <h2>
              Passport of {api.data.name}{' '}
              <span className="note">
                {hasCorpusBuilds ? 'per-stage corpus provenance and licences' : 'every book its cargo names, stage by stage, as the voyage read each list'}
                {api.data.corpus_version ? ` (register ${api.data.corpus_version})` : ''}
              </span>
            </h2>
            <div className="bhand">
              {stages.map((s) => {
                const isCorpus = (s.corpus_sources && s.corpus_sources.length > 0) || (s.corpus_builds && s.corpus_builds.length > 0);
                return (
                  <button key={s.name} type="button" className={`selchip${stage && s.name === stage.name ? ' on' : ''}`} aria-pressed={!!stage && s.name === stage.name} onClick={() => pick(s.name)}>
                    {isCorpus
                      ? `${s.name}${s.kind ? ` · ${s.kind}` : ''}${s.tokens ? ` · ${big(s.tokens)} tok` : ''} · ${s.corpus_sources?.length || 0} sources`
                      : `${s.name} · ${(s.ids.length || s.declared_books || 0).toLocaleString()} books${s.passes ? ` · read ${s.passes}×` : ''}`}
                  </button>
                );
              })}{' '}
              {preset ? <a className="selchip" href={`/ships/${encodeURIComponent(sizeName(preset))}`}>← the passport on the {sizeName(preset)} page</a> : null}
            </div>
            {!stage ? <div className={emptyCls()}>this passport records no stage.</div>
              : stageHasCorpus ? (
                <CorpusStageAudit key={stage.name} runId={api.data.run_id} stage={stage} />
              ) : !stage.ids.length ? (
                <div className={emptyCls()}>the record cannot name this stage’s books: its list <span className="mono">{stage.recipe || '—'}</span> does not resolve{stage.declared_books ? `, and the passport declares ${stage.declared_books.toLocaleString()} books` : ''}.</div>
              ) : !br ? (
                <div className={emptyCls()}>loading the Library catalogue…</div>
              ) : (
                <>
                  <div className="bsummary"><b>{rows.length.toLocaleString()}</b> books · <b>{big(words)}</b> words a pass{stage.passes ? <> · read {stage.passes}× = <b>{big(words * stage.passes)}</b> words</> : null}
                    {missing ? <> · <span className="s">{missing.toLocaleString()} not in the library now</span></> : null}
                    <span className="s"> · list <span className="mono">{stage.recipe}</span></span>
                  </div>
                  <div className="selchips">
                    {tally(rows, 4).slice(0, 8).map(([k, n]) => <span key={`s${k}`} className="selchip" title="source">{sourceName(k)} · {n.toLocaleString()}</span>)}
                    {tally(rows, 5).slice(0, 6).map(([k, n]) => <span key={`k${k}`} className="selchip" title="kind">{k} · {n.toLocaleString()}</span>)}
                    {tally(rows, 3).slice(0, 4).map(([k, n]) => <span key={`l${k}`} className="selchip" title="language">{br.languages?.[k] || k} · {n.toLocaleString()}</span>)}
                  </div>
                  <div className="k mt">
                    The books <span className="s">sorted by <Select className={selectCls('')} value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setMore(200); }}><option value="words">length</option><option value="year">year</option><option value="title">title</option></Select> · </span>
                    <input type="search" placeholder="find a title or writer" value={find} onChange={(e) => { setFind(e.target.value); setMore(200); }} aria-label="find a book in this stage" />
                  </div>
                  <div className="scroll">
                    <table className="selbooks">
                      <thead><tr><th>book</th><th>writer</th><th>lang</th><th>year</th><th>kind</th><th>source</th><th>words</th></tr></thead>
                      <tbody>
                        {shown.slice(0, more).map((b) => (
                          <tr key={b[0]}>
                            <td title={b[1]}><a href="#" onClick={(e) => { e.preventDefault(); void openInReader(b[0]); }}>{cut(b[1], 60)}</a> <span className="s mono">{b[0]}</span></td>
                            <td>{cut(b[2], 28)}</td><td>{b[3]}</td><td title={b[8]}>{b[7] ?? '–'}</td><td title={b[12]}>{b[5]}</td><td>{sourceName(b[4])}</td><td>{big(b[10])}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {shown.length > more ? <button type="button" className="selchip bmore" onClick={() => setMore(more + 200)}>show 200 more ({(shown.length - more).toLocaleString()} left)</button> : null}
                </>
              )}
          </>
        )}
    </section>
  );
}
