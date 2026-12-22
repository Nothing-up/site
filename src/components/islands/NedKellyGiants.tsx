// Interactive "Standing on the Shoulders of Giants" explorer for Ned Kelly 100M (/factory/models/ned-kelly/giants).
// Shows every Charter v8 stage, every single audited Library dataset & licence included in each stage (from Postgres
// library.corpus_build_audit), CSV/JSON provenance export, and a full shout-out directory of open-source papers & tools.

import { useEffect, useMemo, useRef, useState } from 'react';
import giantsManifest from '../../data/ned-kelly-giants.json';
import { GIANT_CATEGORIES, GIANTS, type GiantCategory } from '../../data/ned-kelly-giants-oss';
import { GIANT_PROFILES, type GiantProfile } from '../../data/ned-kelly-giant-profiles';

interface BuildReceipt {
  id: string;
  name: string | null;
  kind: string | null;
  tokens: number | null;
  documents: number | null;
  sha256: string | null;
  asset_uri: string | null;
}

interface StageLibraryItem {
  source_key: string;
  label: string;
  publisher: string | null;
  wing: string;
  room: string | null;
  share: number | null;
  tokens: number | null;
  documents: number | null;
  licence_id: string | null;
  licence_label: string | null;
  licence_spdx: string | null;
  licence_url: string | null;
  commercial_allowed: boolean;
  source_url: string | null;
  library_href: string | null;
  notes: string | null;
  pack_id: string;
}

interface CharterStage {
  ordinal: number;
  stage_name: string;
  short_title: string;
  stage_kind: string | null;
  phase_badge: string;
  context: number;
  budget_label: string;
  hardware: string;
  max_usd_per_hr: number | null;
  spend_cap_usd: number | null;
  objective: string;
  lineage_note: string | null;
  papers_used: string[];
  tools_used: string[];
  builds: BuildReceipt[];
  item_count: number;
  commercial_clean_count: number;
  items: StageLibraryItem[];
}

interface GiantsManifest {
  generated_at: string;
  charter: string;
  version: number;
  summary: {
    stage_count: number;
    unique_library_items: number;
    total_stage_item_links: number;
    all_commercial_clean: boolean;
    licences: {
      id: string;
      label: string;
      spdx: string | null;
      url: string | null;
      commercial_allowed: boolean;
    }[];
  };
  stages: CharterStage[];
}

const DATA = giantsManifest as GiantsManifest;

function fmtCount(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toLocaleString('en-AU');
}

function fmtShare(s: number | null | undefined): string {
  if (s === null || s === undefined) return '—';
  const pct = s * 100;
  return pct >= 1 ? `${pct.toFixed(1)}%` : `${pct.toFixed(2)}%`;
}

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function renderRichText(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
      <code key={i} className="nkg-inline-code">
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

type StageSelection = number | 'all';
type PageSubTab = 'ledger' | string;

function resolveInitialSubTab(): PageSubTab {
  if (typeof window === 'undefined') return 'ledger';
  const params = new URLSearchParams(window.location.search);
  const qTab = params.get('tab')?.trim();
  const hash = window.location.hash.replace(/^#/, '').trim();
  const candidate = qTab || hash;
  if (candidate && GIANT_PROFILES.some((p) => p.id === candidate)) {
    return candidate;
  }
  return 'ledger';
}

export default function NedKellyGiants() {
  const [activeSubTab, setActiveSubTab] = useState<PageSubTab>(() => resolveInitialSubTab());
  const [selectedStage, setSelectedStage] = useState<StageSelection>(1);
  const [itemQuery, setItemQuery] = useState('');
  const [licenceFilter, setLicenceFilter] = useState<string>('all');
  const [wingFilter, setWingFilter] = useState<string>('all');

  const [ossCategory, setOssCategory] = useState<'all' | GiantCategory>('all');
  const [ossQuery, setOssQuery] = useState('');

  const pageTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stageTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const subTabBarRef = useRef<HTMLDivElement | null>(null);

  const pageSubTabs = useMemo(
    () => [
      {
        id: 'ledger' as PageSubTab,
        label: 'Ledger & 32 Giants',
        meta: `${DATA.summary.stage_count} stages · ${GIANTS.length} giants`,
      },
      ...GIANT_PROFILES.map((profile) => ({
        id: profile.id as PageSubTab,
        label: profile.tabLabel,
        meta: profile.tabMeta,
      })),
    ],
    [],
  );

  const activeProfile: GiantProfile | null = useMemo(
    () => (activeSubTab === 'ledger' ? null : GIANT_PROFILES.find((p) => p.id === activeSubTab) ?? null),
    [activeSubTab],
  );

  const giantToProfilesMap = useMemo(() => {
    const map = new Map<string, GiantProfile[]>();
    for (const profile of GIANT_PROFILES) {
      for (const gid of profile.relatedGiantIds) {
        const list = map.get(gid) ?? [];
        list.push(profile);
        map.set(gid, list);
      }
    }
    return map;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopOrHash = () => {
      setActiveSubTab(resolveInitialSubTab());
    };
    window.addEventListener('popstate', onPopOrHash);
    window.addEventListener('hashchange', onPopOrHash);
    return () => {
      window.removeEventListener('popstate', onPopOrHash);
      window.removeEventListener('hashchange', onPopOrHash);
    };
  }, []);

  function selectPageSubTab(nextId: PageSubTab, scrollToBar = false) {
    setActiveSubTab(nextId);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (nextId === 'ledger') {
        url.searchParams.delete('tab');
        if (GIANT_PROFILES.some((p) => `#${p.id}` === url.hash)) {
          url.hash = '';
        }
      } else {
        url.searchParams.set('tab', nextId);
        url.hash = '';
      }
      window.history.replaceState(null, '', url.toString());
    }
    if (scrollToBar) {
      subTabBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function onPageTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % pageSubTabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + pageSubTabs.length) % pageSubTabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = pageSubTabs.length - 1;
    else return;
    e.preventDefault();
    selectPageSubTab(pageSubTabs[next].id);
    pageTabRefs.current[next]?.focus();
  }

  const stageTabs: { id: StageSelection; short: string; badge: string }[] = useMemo(
    () => [
      ...DATA.stages.map((s) => ({
        id: s.ordinal as StageSelection,
        short: `Stage ${s.ordinal}`,
        badge: `${s.item_count} items`,
      })),
      {
        id: 'all',
        short: 'All 7 stages',
        badge: `${DATA.summary.unique_library_items} unique`,
      },
    ],
    [],
  );

  const activeStageObj = useMemo(
    () => (selectedStage === 'all' ? null : DATA.stages.find((s) => s.ordinal === selectedStage) ?? DATA.stages[0]),
    [selectedStage],
  );

  // Build rows for either the selected stage or a deduplicated cross-stage union with stage membership badges
  const rawRows = useMemo(() => {
    if (activeStageObj) {
      return activeStageObj.items.map((item) => ({
        ...item,
        stageOrdinals: [activeStageObj.ordinal],
      }));
    }
    const map = new Map<string, StageLibraryItem & { stageOrdinals: number[] }>();
    for (const st of DATA.stages) {
      for (const item of st.items) {
        const existing = map.get(item.source_key);
        if (existing) {
          if (!existing.stageOrdinals.includes(st.ordinal)) {
            existing.stageOrdinals.push(st.ordinal);
          }
          if ((item.tokens ?? 0) > (existing.tokens ?? 0)) existing.tokens = item.tokens;
          if ((item.documents ?? 0) > (existing.documents ?? 0)) existing.documents = item.documents;
        } else {
          map.set(item.source_key, { ...item, stageOrdinals: [st.ordinal] });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => (b.tokens ?? -1) - (a.tokens ?? -1) || a.label.localeCompare(b.label));
  }, [activeStageObj]);

  const availableLicences = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rawRows) {
      if (r.licence_id) map.set(r.licence_id, r.licence_label || r.licence_id);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [rawRows]);

  const availableWings = useMemo(() => {
    const set = new Set<string>();
    for (const r of rawRows) if (r.wing) set.add(r.wing);
    return Array.from(set).sort();
  }, [rawRows]);

  const filteredRows = useMemo(() => {
    const q = itemQuery.trim().toLowerCase();
    return rawRows.filter((r) => {
      if (licenceFilter !== 'all' && r.licence_id !== licenceFilter) return false;
      if (wingFilter !== 'all' && r.wing !== wingFilter) return false;
      if (!q) return true;
      return (
        r.label.toLowerCase().includes(q) ||
        r.source_key.toLowerCase().includes(q) ||
        (r.publisher ?? '').toLowerCase().includes(q) ||
        (r.licence_label ?? '').toLowerCase().includes(q) ||
        (r.notes ?? '').toLowerCase().includes(q) ||
        r.pack_id.toLowerCase().includes(q)
      );
    });
  }, [rawRows, itemQuery, licenceFilter, wingFilter]);

  const filteredGiants = useMemo(() => {
    const q = ossQuery.trim().toLowerCase();
    return GIANTS.filter((g) => {
      if (ossCategory !== 'all' && g.category !== ossCategory) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.authorsOrOrg.toLowerCase().includes(q) ||
        g.whatItIs.toLowerCase().includes(q) ||
        g.howNedUsesIt.toLowerCase().includes(q) ||
        g.licence.toLowerCase().includes(q) ||
        g.stages.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [ossCategory, ossQuery]);

  function onStageTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % stageTabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + stageTabs.length) % stageTabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = stageTabs.length - 1;
    else return;
    e.preventDefault();
    setSelectedStage(stageTabs[next].id);
    setLicenceFilter('all');
    setWingFilter('all');
    stageTabRefs.current[next]?.focus();
  }

  function exportCsv() {
    const headers = [
      'stage',
      'pack_id',
      'source_key',
      'label',
      'publisher',
      'wing',
      'share',
      'tokens',
      'documents',
      'licence_id',
      'licence_label',
      'licence_spdx',
      'commercial_allowed',
      'source_url',
      'notes',
    ];
    const lines = [headers.join(',')];
    for (const r of filteredRows) {
      lines.push(
        [
          r.stageOrdinals.map((o) => `Stage ${o}`).join(';'),
          r.pack_id,
          r.source_key,
          r.label,
          r.publisher ?? '',
          r.wing,
          r.share ?? '',
          r.tokens ?? '',
          r.documents ?? '',
          r.licence_id ?? '',
          r.licence_label ?? '',
          r.licence_spdx ?? '',
          r.commercial_allowed,
          r.source_url ?? '',
          r.notes ?? '',
        ]
          .map(csvEscape)
          .join(','),
      );
    }
    const slug = activeStageObj ? `stage-${activeStageObj.ordinal}` : 'all-7-stages';
    downloadBlob(
      `ned-kelly-100m-charter-v${DATA.version}-${slug}-library.csv`,
      `${lines.join('\n')}\n`,
      'text/csv;charset=utf-8',
    );
  }

  function exportJson() {
    const slug = activeStageObj ? `stage-${activeStageObj.ordinal}` : 'all-7-stages';
    const doc = activeStageObj
      ? { charter: DATA.charter, version: DATA.version, generated_at: DATA.generated_at, stage: activeStageObj }
      : DATA;
    downloadBlob(
      `ned-kelly-100m-charter-v${DATA.version}-${slug}-library.json`,
      `${JSON.stringify(doc, null, 2)}\n`,
      'application/json;charset=utf-8',
    );
  }

  return (
    <div className="nkg-wrap">
      {/* HERO */}
      <header className="e100-hero">
        <div className="e100-eyebrow">
          <span>Ned Kelly 100M · Charter v{DATA.version}</span>
          <span className="e100-sep">·</span>
          <span>Full Stage-by-Stage Provenance &amp; Open-Source Credit</span>
          <span className="e100-sep">·</span>
          <span>100% Commercial-Clean</span>
        </div>
        <h1 className="nkt-h1">Standing on the Shoulders of Giants</h1>
        <p className="nkt-lede">
          A 103-million-parameter model trained for roughly ~$120 on rented GPUs only exists because hundreds of
          researchers, dataset stewards, kernel authors, and open-source maintainers published their work in the open.
          Below is the complete, unredacted ledger for every stage of Ned Kelly 100M’s Charter v{DATA.version}—literally
          every Library dataset and SPDX licence we fed into each stage, followed by a direct shout-out to every paper,
          kernel, benchmark, and open tool that made this boat float.
        </p>

        <div className="nkt-kpis">
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">{DATA.summary.stage_count} Stages</div>
            <div className="nkt-kpi-lbl">Charter v{DATA.version} Ledger</div>
            <div className="nkt-kpi-sub">40B S1 done → 17B 4K (@22048) → 8B 8K QAT EMA → SFT v7 → SimPO v6 → RLVR v5 All-9</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">{DATA.summary.unique_library_items} Items</div>
            <div className="nkt-kpi-lbl">Audited Library Sources</div>
            <div className="nkt-kpi-sub">
              {DATA.summary.total_stage_item_links} stage-item receipts from <code>library.corpus_build_audit</code>
            </div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">{DATA.summary.all_commercial_clean ? '100%' : 'Audited'}</div>
            <div className="nkt-kpi-lbl">Commercial-Clean Licences</div>
            <div className="nkt-kpi-sub">{DATA.summary.licences.length} open licences · zero NC/viral/scraped traps</div>
          </div>
          <div className="nkt-kpi">
            <div className="nkt-kpi-val">{GIANTS.length} Giants</div>
            <div className="nkt-kpi-lbl">Papers, Kernels &amp; OSS Tools</div>
            <div className="nkt-kpi-sub">Every paper, CUDA/MLX kernel, benchmark &amp; runtime credited below</div>
          </div>
        </div>
      </header>

      {/* PAGE SUBTABS: LEDGER & 32 GIANTS vs GIANT PROFILES */}
      <div ref={subTabBarRef} className="nkg-subtab-bar">
        <span className="nkg-subtab-kicker">Shoulders of Giants</span>
        <div className="nkg-subtab-list" role="tablist" aria-label="Shoulders of Giants views">
          {pageSubTabs.map((tab, idx) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  pageTabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`giants-subtab-${tab.id}`}
                aria-selected={active}
                aria-controls={`giants-subpanel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                className={`nkg-subtab${active ? ' active' : ''}`}
                onClick={() => selectPageSubTab(tab.id)}
                onKeyDown={(e) => onPageTabKeyDown(e, idx)}
              >
                <span className="nkg-subtab-label">{tab.label}</span>
                <span className="nkg-subtab-meta">{tab.meta}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeProfile ? (
        <div
          id={`giants-subpanel-${activeProfile.id}`}
          role="tabpanel"
          aria-labelledby={`giants-subtab-${activeProfile.id}`}
          className="nkg-profile-panel"
        >
          {/* PROFILE HEADER CARD */}
          <section className="nkt-bench-card nkg-profile-hero" aria-labelledby="nkg-profile-name">
            <div className="nkg-profile-head">
              <div>
                <div className="nkt-bench-kicker">{activeProfile.kicker}</div>
                <h2 id="nkg-profile-name" className="nkg-profile-name">
                  {activeProfile.name}
                </h2>
                <p className="nkg-profile-headline">{activeProfile.headline}</p>
                <div className="nkg-profile-role">{activeProfile.roleLine}</div>
                <div className="nkg-profile-bg">{activeProfile.background}</div>
              </div>
              <div className="nkg-profile-actions">
                <button
                  type="button"
                  className="nkt-fbtn"
                  onClick={() => selectPageSubTab('ledger')}
                >
                  ← Back to Ledger &amp; 32 Giants
                </button>
              </div>
            </div>

            <p className="nkg-profile-summary">{renderRichText(activeProfile.summary)}</p>

            <div className="nkg-profile-links" aria-label={`External links for ${activeProfile.name}`}>
              {activeProfile.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nkg-profile-link"
                >
                  {link.label} ↗
                </a>
              ))}
            </div>

            <div className="nkg-profile-stats">
              {activeProfile.stats.map((st) => (
                <div key={st.label} className="nkt-kpi">
                  <div className="nkt-kpi-val">{st.value}</div>
                  <div className="nkt-kpi-lbl">{st.label}</div>
                  <div className="nkt-kpi-sub">{st.detail}</div>
                </div>
              ))}
            </div>
          </section>

          {/* WHY IT MATTERS ESSAY */}
          <section className="nkg-section" aria-labelledby="nkg-profile-why">
            <div className="nkg-sec-head">
              <div className="nkt-bench-kicker">Impact Analysis · Why This Work Is Load-Bearing</div>
              <h3 id="nkg-profile-why" className="nkg-h2">
                {activeProfile.whyItMattersTitle}
              </h3>
            </div>
            <div className="nkg-profile-essay">
              {activeProfile.whyItMattersParagraphs.map((para, idx) => (
                <p key={idx}>{renderRichText(para)}</p>
              ))}
            </div>
          </section>

          {/* RESEARCH & OPEN-SOURCE ARC */}
          <section className="nkg-section" aria-labelledby="nkg-profile-arc">
            <div className="nkg-sec-head">
              <div className="nkt-bench-kicker">{activeProfile.arcKicker}</div>
              <h3 id="nkg-profile-arc" className="nkg-h2">
                {activeProfile.arcTitle}
              </h3>
              <p className="nkg-sec-sub">{activeProfile.arcSubtitle}</p>
            </div>

            <div className="nkg-milestone-list">
              {activeProfile.milestones.map((m, idx) => (
                <article key={m.title} className="nkg-milestone-card">
                  <div className="nkg-milestone-step">
                    <span className="nkg-milestone-num">0{idx + 1}</span>
                    <span className="nkg-milestone-year">{m.year}</span>
                  </div>
                  <div className="nkg-milestone-body">
                    <div className="nkg-giant-top">
                      <span className="nkg-giant-cat">{m.tag}</span>
                    </div>
                    <h4 className="nkg-giant-title">
                      <a href={m.url} target="_blank" rel="noopener noreferrer">
                        {renderRichText(m.title)} ↗
                      </a>
                    </h4>
                    <div className="nkg-giant-by">{m.citation}</div>
                    <p className="nkg-giant-what">
                      <strong>Contribution:</strong> {renderRichText(m.summary)}
                    </p>
                    <p className="nkg-giant-how">
                      <strong>In Ned Kelly 100M:</strong> {renderRichText(m.nedConnection)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* DIRECT WIRING INTO NED KELLY */}
          <section className="nkg-section" aria-labelledby="nkg-profile-wiring">
            <div className="nkg-sec-head">
              <div className="nkt-bench-kicker">Engine Wiring · Exact Footprint in Charter v{DATA.version}</div>
              <h3 id="nkg-profile-wiring" className="nkg-h2">
                How {activeProfile.name}’s Work Runs Inside Ned Kelly 100M
              </h3>
            </div>

            <div className="nkg-wiring-grid">
              {activeProfile.nedWiring.map((w) => (
                <div key={w.title} className="nkg-wiring-card">
                  <div className="nkg-wiring-title">{w.title}</div>
                  <div className="nkg-wiring-spec">
                    <code>{w.spec}</code>
                  </div>
                  <p className="nkg-wiring-detail">{renderRichText(w.detail)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* RELATED GIANTS CARDS */}
          <section className="nkg-section" aria-labelledby="nkg-profile-related">
            <div className="nkg-sec-head">
              <div className="nkt-bench-kicker">Credited Entries in the 32-Giant Directory</div>
              <h3 id="nkg-profile-related" className="nkg-h2">
                Linked Giants in Ned Kelly’s Ledger
              </h3>
            </div>
            <div className="nkg-oss-grid">
              {GIANTS.filter((g) => activeProfile.relatedGiantIds.includes(g.id)).map((g) => (
                <article key={g.id} className="nkg-giant-card">
                  <div className="nkg-giant-top">
                    <span className="nkg-giant-cat">
                      {GIANT_CATEGORIES.find((c) => c.id === g.category)?.label ?? g.category}
                    </span>
                    <span className="nkg-giant-lic">{g.licence}</span>
                  </div>
                  <h4 className="nkg-giant-title">
                    <a href={g.url} target="_blank" rel="noopener noreferrer">
                      {renderRichText(g.name)} ↗
                    </a>
                  </h4>
                  <div className="nkg-giant-by">
                    {g.authorsOrOrg} · {g.year}
                  </div>
                  <p className="nkg-giant-what">
                    <strong>What it is:</strong> {renderRichText(g.whatItIs)}
                  </p>
                  <p className="nkg-giant-how">
                    <strong>How Ned Kelly uses it:</strong> {renderRichText(g.howNedUsesIt)}
                  </p>
                  <div className="nkg-tag-row">
                    {g.stages.map((st) => (
                      <span key={st} className="nkg-tag">
                        {st}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            <div className="nkt-bench-note nkg-profile-note">
              <strong>Independent credit:</strong> {activeProfile.editorialNote}
            </div>
          </section>
        </div>
      ) : (
        <div
          id="giants-subpanel-ledger"
          role="tabpanel"
          aria-labelledby="giants-subtab-ledger"
        >
      {/* SECTION 1: STAGE-BY-STAGE CHARTER + INSPECTABLE LIBRARY MANIFEST */}
      <section className="nkg-section" aria-labelledby="nkg-stages-heading">
        <div className="nkg-sec-head">
          <div>
            <div className="nkt-bench-kicker">Part I · Stage-by-Stage Charter &amp; Library Manifest</div>
            <h2 id="nkg-stages-heading" className="nkg-h2">
              Inspect Every Stage, Every Dataset &amp; Every Licence
            </h2>
            <p className="nkg-sec-sub">
              Select any of the seven Charter v{DATA.version} stages (or view all seven combined) to inspect its exact
              objective, hardware cap, research papers, build SHA-256 receipts, and every single Library dataset &amp;
              licence included in its training pack.
            </p>
          </div>
        </div>

        {/* Stage selector tablist */}
        <div className="nkt-pills" role="tablist" aria-label="Ned Kelly 100M Charter stages">
          {stageTabs.map((tab, idx) => {
            const active = selectedStage === tab.id;
            return (
              <button
                key={String(tab.id)}
                ref={(el) => {
                  stageTabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`stage-tab-${tab.id}`}
                aria-selected={active}
                aria-controls="stage-manifest-panel"
                tabIndex={active ? 0 : -1}
                className={`nkt-pill nkg-stage-pill${active ? ' active' : ''}`}
                onClick={() => {
                  setSelectedStage(tab.id);
                  setLicenceFilter('all');
                  setWingFilter('all');
                }}
                onKeyDown={(e) => onStageTabKeyDown(e, idx)}
              >
                <span>{tab.short}</span>
                <span className="nkg-pill-count">{tab.badge}</span>
              </button>
            );
          })}
        </div>

        {/* Stage Dossier Panel */}
        <div
          id="stage-manifest-panel"
          role="tabpanel"
          aria-labelledby={`stage-tab-${selectedStage}`}
          className="nkt-bench-card"
        >
          {activeStageObj ? (
            <div className="nkg-stage-dossier">
              <div className="nkt-bench-top">
                <div>
                  <div className="nkt-bench-kicker">
                    PG Stage {activeStageObj.ordinal} ·{' '}
                    {(activeStageObj.stage_kind ?? activeStageObj.builds[0]?.kind ?? 'stage').toUpperCase()} ·{' '}
                    {activeStageObj.phase_badge}
                  </div>
                  <h3 className="nkt-bench-title">{activeStageObj.short_title}</h3>
                  <p className="nkt-bench-what">{activeStageObj.objective}</p>
                  <div className="nkt-bench-spec">
                    <code>{activeStageObj.stage_name}</code> · {activeStageObj.budget_label} ·{' '}
                    {activeStageObj.hardware}
                    {activeStageObj.spend_cap_usd !== null ? ` · $${activeStageObj.spend_cap_usd} hard cap` : ''}
                  </div>
                </div>
                <div className="nkt-bench-badge-col">
                  <div className="nkt-rank-box">
                    <div className="nkt-rank-val">{activeStageObj.item_count}</div>
                    <div className="nkt-rank-lbl">Library items</div>
                  </div>
                  <div className="nkt-rank-box">
                    <div className="nkt-rank-val">
                      {activeStageObj.commercial_clean_count}/{activeStageObj.item_count}
                    </div>
                    <div className="nkt-rank-lbl">Commercial clean</div>
                  </div>
                </div>
              </div>

              {activeStageObj.lineage_note && (
                <div className="nkt-bench-note">
                  <strong>Pack lineage:</strong> {activeStageObj.lineage_note}
                </div>
              )}

              {/* Build receipts & stage research/tools strip */}
              <div className="nkg-meta-grid">
                <div className="nkg-meta-box">
                  <div className="nkg-meta-label">Papers &amp; Ideas Applied in Stage {activeStageObj.ordinal}</div>
                  <div className="nkg-tag-row">
                    {activeStageObj.papers_used.map((p) => (
                      <span key={p} className="nkg-tag is-paper">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="nkg-meta-box">
                  <div className="nkg-meta-label">Open-Source Tools Running Stage {activeStageObj.ordinal}</div>
                  <div className="nkg-tag-row">
                    {activeStageObj.tools_used.map((t) => (
                      <span key={t} className="nkg-tag is-tool">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {activeStageObj.builds.length > 0 && (
                <div className="nkg-builds-bar">
                  <span className="nkg-builds-kicker">Audited Postgres Corpus Builds:</span>
                  {activeStageObj.builds.map((b) => (
                    <span key={b.id} className="nkg-build-chip">
                      <code>{b.id}</code>
                      {b.tokens ? ` · ${fmtCount(b.tokens)} tok` : ''}
                      {b.documents ? ` · ${fmtCount(b.documents)} docs` : ''}
                      {b.sha256 ? ` · sha256:${b.sha256.slice(0, 10)}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="nkg-stage-dossier">
              <div className="nkt-bench-kicker">Complete Charter v{DATA.version} Union · Stages 1 through 7</div>
              <h3 className="nkt-bench-title">Every Unique Library Dataset Across the Entire 100M Voyage</h3>
              <p className="nkt-bench-what">
                All {DATA.summary.unique_library_items} unique sources across pretraining (2K, 4K + Anneal Booster, 8K
                QAT), SFT, SimPO, and Dr. GRPO RLVR. Every single item below is verified commercial-clean with its exact
                SPDX licence and upstream link.
              </p>
              <div className="nkg-licence-strip">
                {DATA.summary.licences.map((lic) => (
                  <button
                    key={lic.id}
                    type="button"
                    className={`nkg-lic-chip${licenceFilter === lic.id ? ' active' : ''}`}
                    onClick={() => setLicenceFilter(licenceFilter === lic.id ? 'all' : lic.id)}
                  >
                    <span>{lic.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filter & export controls */}
          <div className="nkg-controls">
            <label className="nkg-search-wrap">
              <span className="sr-only">Filter library items</span>
              <input
                type="search"
                className="nkg-search"
                value={itemQuery}
                onChange={(e) => setItemQuery(e.target.value)}
                placeholder="Search dataset, key, licence, or notes…"
                aria-label="Search library items in this stage"
              />
            </label>

            <label className="nkg-select-wrap">
              <span className="nkg-ctrl-lbl">Licence</span>
              <select
                className="nkg-select"
                value={licenceFilter}
                onChange={(e) => setLicenceFilter(e.target.value)}
                aria-label="Filter by licence"
              >
                <option value="all">All licences ({availableLicences.length})</option>
                {availableLicences.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="nkg-select-wrap">
              <span className="nkg-ctrl-lbl">Wing</span>
              <select
                className="nkg-select"
                value={wingFilter}
                onChange={(e) => setWingFilter(e.target.value)}
                aria-label="Filter by library wing"
              >
                <option value="all">All wings ({availableWings.length})</option>
                {availableWings.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>

            <div className="nkg-export-group">
              <button type="button" className="nkt-fbtn" onClick={exportCsv}>
                Export CSV
              </button>
              <button type="button" className="nkt-fbtn" onClick={exportJson}>
                Export JSON
              </button>
            </div>
          </div>

          <div className="nkg-table-meta">
            Showing <strong>{filteredRows.length}</strong> of {rawRows.length} library items
            {activeStageObj ? ` in Stage ${activeStageObj.ordinal}` : ' across all 7 stages'}
            {(itemQuery || licenceFilter !== 'all' || wingFilter !== 'all') && (
              <button
                type="button"
                className="nkg-clear-btn"
                onClick={() => {
                  setItemQuery('');
                  setLicenceFilter('all');
                  setWingFilter('all');
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Full Library Table */}
          <div className="nkg-table-scroll">
            <table className="nkg-table">
              <thead>
                <tr>
                  <th>Library Item &amp; Provenance</th>
                  <th>Wing</th>
                  {!activeStageObj && <th>Stages</th>}
                  <th className="num">Share</th>
                  <th className="num">Tokens</th>
                  <th className="num">Docs / Pairs</th>
                  <th>Licence &amp; Commercial</th>
                  <th>Links</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={activeStageObj ? 7 : 8} className="nkg-empty">
                      No library items match those filters.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((item) => (
                    <tr key={`${item.pack_id}:${item.source_key}`}>
                      <td>
                        <div className="nkg-item-name">{item.label}</div>
                        <div className="nkg-item-meta">
                          <code>{item.source_key}</code>
                          {item.publisher ? ` · ${item.publisher}` : ''}
                          {activeStageObj && activeStageObj.builds.length > 1 ? ` · ${item.pack_id}` : ''}
                        </div>
                        {item.notes && <div className="nkg-item-notes">{item.notes}</div>}
                      </td>
                      <td>
                        <span className="nkg-wing-pill">{item.wing}</span>
                      </td>
                      {!activeStageObj && (
                        <td>
                          <div className="nkg-stage-badges">
                            {item.stageOrdinals.map((o) => (
                              <span key={o} className="nkg-sbadge">
                                S{o}
                              </span>
                            ))}
                          </div>
                        </td>
                      )}
                      <td className="num mono">{fmtShare(item.share)}</td>
                      <td className="num mono">{fmtCount(item.tokens)}</td>
                      <td className="num mono">{fmtCount(item.documents)}</td>
                      <td>
                        <div className="nkg-lic-cell">
                          {item.licence_url ? (
                            <a
                              href={item.licence_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="nkg-lic-badge"
                            >
                              {item.licence_label || item.licence_id}
                            </a>
                          ) : (
                            <span className="nkg-lic-badge">{item.licence_label || item.licence_id || 'Open'}</span>
                          )}
                          <span className={`nkg-comm-flag${item.commercial_allowed ? ' is-ok' : ''}`}>
                            {item.commercial_allowed ? '✓ Commercial OK' : 'Restricted'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="nkg-links-cell">
                          {item.library_href && (
                            <a href={item.library_href} className="nkg-link">
                              Library →
                            </a>
                          )}
                          {item.source_url && (
                            <a
                              href={item.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="nkg-link is-ext"
                            >
                              Source ↗
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 2: STANDING ON THE SHOULDERS OF GIANTS — OPEN-SOURCE TOOLS & RESEARCH */}
      <section className="nkg-section" aria-labelledby="nkg-oss-heading">
        <div className="nkg-sec-head">
          <div>
            <div className="nkt-bench-kicker">Part II · Open-Source Research, Kernels, Benchmarks &amp; Tooling</div>
            <h2 id="nkg-oss-heading" className="nkg-h2">
              Every Paper, Kernel &amp; Open Tool We Stood On
            </h2>
            <p className="nkg-sec-sub">
              Nothing Up did not invent linear attention, fused Triton kernels, QAT, SimPO, Dr. GRPO, MCP, WebGPU, or
              PostgreSQL. We read the papers, tested every claim in cheap bake-offs, wired the best open-source tools
              together, and published our own engine under Apache-2.0 so the next team starts even higher.
            </p>
          </div>
        </div>

        <div className="nkg-oss-toolbar">
          <div className="nkt-filter-group" role="group" aria-label="Filter open-source giants by category">
            {GIANT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`nkt-fbtn${ossCategory === cat.id ? ' active' : ''}`}
                aria-pressed={ossCategory === cat.id}
                onClick={() => setOssCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <label className="nkg-search-wrap nkg-oss-search">
            <span className="sr-only">Filter open-source tools and research</span>
            <input
              type="search"
              className="nkg-search"
              value={ossQuery}
              onChange={(e) => setOssQuery(e.target.value)}
              placeholder="Search paper, author, kernel, or tool…"
              aria-label="Search open-source tools and research"
            />
          </label>
        </div>

        <div className="nkg-oss-grid">
          {filteredGiants.map((g) => {
            const linkedProfiles = giantToProfilesMap.get(g.id) ?? [];
            return (
              <article key={g.id} className="nkg-giant-card">
                <div className="nkg-giant-top">
                  <span className="nkg-giant-cat">
                    {GIANT_CATEGORIES.find((c) => c.id === g.category)?.label ?? g.category}
                  </span>
                  <span className="nkg-giant-lic">{g.licence}</span>
                </div>
                <h3 className="nkg-giant-title">
                  <a href={g.url} target="_blank" rel="noopener noreferrer">
                    {renderRichText(g.name)} ↗
                  </a>
                </h3>
                <div className="nkg-giant-by">
                  {g.authorsOrOrg} · {g.year}
                </div>
                <p className="nkg-giant-what">
                  <strong>What it is:</strong> {renderRichText(g.whatItIs)}
                </p>
                <p className="nkg-giant-how">
                  <strong>How Ned Kelly uses it:</strong> {renderRichText(g.howNedUsesIt)}
                </p>
                <div className="nkg-tag-row">
                  {g.stages.map((st) => (
                    <span key={st} className="nkg-tag">
                      {st}
                    </span>
                  ))}
                </div>
                {linkedProfiles.length > 0 && (
                  <div className="nkg-giant-profile-cta">
                    {linkedProfiles.map((profile) => (
                      <button
                        key={profile.id}
                        type="button"
                        className="nkg-profile-jump"
                        onClick={() => selectPageSubTab(profile.id, true)}
                      >
                        Read Giant Profile: {profile.name} →
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {filteredGiants.length === 0 && (
          <div className="nkg-empty-box">No papers or tools match “{ossQuery}”.</div>
        )}
      </section>
        </div>
      )}

      {/* FOOTER CALLOUT */}
      <footer className="nkg-footer">
        <p>
          <strong>Audit or fork the whole stack:</strong> Every line of Nothing Up’s engine, verifier, WebGPU runner,
          and site is Apache-2.0 on{' '}
          <a href="https://github.com/Nothing-up" target="_blank" rel="noopener noreferrer">
            github.com/Nothing-up
          </a>
          . Browse every book and source licence in <a href="/library">The Library</a>, inspect the{' '}
          <a href="/factory/models/ned-kelly#bake-off">Charter v10 spec &amp; 5-arm bake-off</a>, walk the{' '}
          <a href="/factory/models/ned-kelly/checkpoints">Checkpoints visual journey</a>, or check live scores on{' '}
          <a href="/factory/models/ned-kelly/testing">Testing &amp; Methodology</a>.
        </p>
        <p className="nkg-stamp">
          Provenance snapshot exported from Postgres <code>fleet.charter_stages</code> &amp;{' '}
          <code>library.corpus_build_audit</code> (Charter v{DATA.version} · {DATA.generated_at.slice(0, 10)}).
        </p>
      </footer>
    </div>
  );
}
