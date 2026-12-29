// Dataset & Licence Provenance Ledger for Ned Kelly 100M (/models/ned-kelly/ledger).
// Renders the 123 audited commercial-clean Library sources across Stages 1–7 (Stage 2 skipped), SHA-256 build
// receipts, stage/licence/wing filters, and CSV/JSON export. Researcher profiles and the 32 open-source credits live
// in the unified directory at /giants.

import { useMemo, useRef, useState } from 'react';
import giantsManifest from '../../data/ned-kelly-giants.json';
import { Select } from '@/components/ui/select';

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
  phase_badge: string;
  context: number;
  budget_label: string;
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

type StageSelection = number | 'all';

function stageKindLabel(stage: CharterStage): string {
  const kind = stage.builds[0]?.kind;
  if (kind) return kind.toUpperCase();
  return stage.phase_badge.toUpperCase();
}

export default function NedKellyGiants() {
  const [selectedStage, setSelectedStage] = useState<StageSelection>(1);
  const [itemQuery, setItemQuery] = useState('');
  const [licenceFilter, setLicenceFilter] = useState<string>('all');
  const [wingFilter, setWingFilter] = useState<string>('all');
  const stageTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeStageCount = useMemo(
    () => DATA.stages.filter((s) => s.item_count > 0 || s.builds.length > 0).length,
    [],
  );

  const stageTabs: { id: StageSelection; short: string; badge: string }[] = useMemo(
    () => [
      ...DATA.stages.map((s) => ({
        id: s.ordinal as StageSelection,
        short: `Stage ${s.ordinal}`,
        badge: s.item_count > 0 ? `${s.item_count} items` : 'Skipped',
      })),
      {
        id: 'all',
        short: `All ${DATA.summary.stage_count} stages`,
        badge: `${DATA.summary.unique_library_items} unique`,
      },
    ],
    [],
  );

  const activeStageObj = useMemo(
    () => (selectedStage === 'all' ? null : DATA.stages.find((s) => s.ordinal === selectedStage) ?? DATA.stages[0]),
    [selectedStage],
  );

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
    const slug = activeStageObj ? `stage-${activeStageObj.ordinal}` : `all-${DATA.summary.stage_count}-stages`;
    downloadBlob(
      `ned-kelly-100m-charter-v${DATA.version}-${slug}-library.csv`,
      `${lines.join('\n')}\n`,
      'text/csv;charset=utf-8',
    );
  }

  function exportJson() {
    const slug = activeStageObj ? `stage-${activeStageObj.ordinal}` : `all-${DATA.summary.stage_count}-stages`;
    const doc = activeStageObj
      ? { charter: DATA.charter, version: DATA.version, generated_at: DATA.generated_at, stage: activeStageObj }
      : DATA;
    downloadBlob(
      `ned-kelly-100m-charter-v${DATA.version}-${slug}-library.json`,
      `${JSON.stringify(doc, null, 2)}\n`,
      'application/json;charset=utf-8',
    );
  }

  const stageUsesPackCount = activeStageObj ? activeStageObj.ordinal >= 5 : false;

  return (
    <div className="nkg-wrap">
      <header className="nkc-hero">
        <div className="nkc-eyebrow">Ned Kelly 100M · Dataset &amp; Licence Provenance Ledger · Charter v{DATA.version} → v20</div>
        <h1 className="nkc-h1">Dataset &amp; Licence Provenance Ledger</h1>
        <p className="nkc-lede">
          Every Library dataset, licence, and SHA-256 build receipt audited across Ned Kelly 100M’s{' '}
          {DATA.summary.stage_count}-stage Charter v{DATA.version} foundation and post-training pipeline. The shipped{' '}
          <strong>Charter v20 (Operation 7–0)</strong> flagship builds directly on these{' '}
          {DATA.summary.unique_library_items} audited commercial-clean Library sources (branched from Stage 4a 63.81B
          EMA with SFT Bridge v10, KL-DPO v9, and Dr. GRPO RLVR v8). Looking for researcher deep-dives or the 32
          open-source credits? Visit{' '}
          <a href="/giants?model=ned-kelly" style={{ color: '#f0cf82' }}>
            Giants (Ned Kelly 100M)
          </a>{' '}
          or{' '}
          <a href="/giants?view=credits" style={{ color: '#f0cf82' }}>
            32 Open-Source Credits
          </a>
          .
        </p>
        <div className="nkc-kpis">
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">{DATA.summary.stage_count} Stages</div>
            <div className="nkc-kpi-lbl">Charter v{DATA.version} Audited Ledger</div>
            <div className="nkc-kpi-sub">{activeStageCount} finished, Stage 2 skipped · foundation of Op 7–0</div>
          </div>
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">{DATA.summary.unique_library_items} Items</div>
            <div className="nkc-kpi-lbl">Audited Library Sources</div>
            <div className="nkc-kpi-sub">{DATA.summary.total_stage_item_links} stage-item entries across all packs</div>
          </div>
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">{DATA.summary.all_commercial_clean ? '100%' : 'Audited'}</div>
            <div className="nkc-kpi-lbl">Commercial-Clean Licences</div>
            <div className="nkc-kpi-sub">{DATA.summary.licences.length} open licences · zero non-commercial traps</div>
          </div>
          <div className="nkc-kpi">
            <div className="nkc-kpi-val">SHA-256</div>
            <div className="nkc-kpi-lbl">Build Receipts</div>
            <div className="nkc-kpi-sub">Export filtered CSV or full JSON manifest below</div>
          </div>
        </div>
      </header>

      <div className="nkg-callout" role="note" style={{ marginBottom: 24 }}>
        <strong>Charter v20 Operation 7–0 note:</strong> The 123 audited commercial-clean Library sources listed below
        underpin the shipped Charter v20 flagship (<code>op70-champion-soup</code>). Post-training stages SFT Bridge
        v10, KL-DPO v9, and Dr. GRPO RLVR v8 continued from Stage 4a EMA on these same 38-split decontaminated pools.
        For individual researcher profiles and all 32 open-source tool/paper credits, browse{' '}
        <a href="/giants?model=ned-kelly" style={{ color: '#f0cf82' }}>
          /giants?model=ned-kelly
        </a>{' '}
        and{' '}
        <a href="/giants?view=credits" style={{ color: '#f0cf82' }}>
          /giants?view=credits
        </a>
        .
      </div>

      {/* STAGE-BY-STAGE CHARTER & LIBRARY MANIFEST */}
      <section className="nkc-section" aria-labelledby="nkg-stages-heading">
        <div className="nkc-sec-head">
          <span className="nkc-kicker">01 · Stage-by-stage provenance</span>
          <h2 id="nkg-stages-heading">Inspect every stage, dataset, and licence</h2>
          <p>
            Pick any of the {DATA.summary.stage_count} audited Charter v{DATA.version} stages (or view all{' '}
            {DATA.summary.stage_count} combined) to inspect its objective, build receipts, and every audited Library
            dataset included in it. Stage 1–4 token counts are estimates derived from pack shares; Stage 5–7 counts
            come directly from the finished training packs.
          </p>
        </div>

        <div className="nkc-lens-bar" role="tablist" aria-label="Ned Kelly 100M Charter stages">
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
                className={`nkc-pill nkg-stage-pill${active ? ' active' : ''}`}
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

        <div
          id="stage-manifest-panel"
          role="tabpanel"
          aria-labelledby={`stage-tab-${selectedStage}`}
          className="nkg-card"
        >
          {activeStageObj ? (
            <div>
              <div className="nkg-dossier-top">
                <div className="nkg-dossier-main">
                  <span className="nkc-kicker">
                    Stage {activeStageObj.ordinal} · {stageKindLabel(activeStageObj)} · {activeStageObj.phase_badge}
                  </span>
                  <h3 className="nkg-dossier-title">{activeStageObj.short_title}</h3>
                  <p className="nkg-dossier-what">{activeStageObj.objective}</p>
                  <div className="nkg-dossier-spec">
                    <code>{activeStageObj.stage_name}</code> · {activeStageObj.budget_label}
                  </div>
                </div>
                <div className="nkg-badge-col">
                  <div className="nkg-stat-box">
                    <div className="nkg-stat-val">{activeStageObj.item_count}</div>
                    <div className="nkg-stat-lbl">Library items</div>
                  </div>
                  <div className="nkg-stat-box">
                    <div className="nkg-stat-val">
                      {activeStageObj.item_count > 0
                        ? `${activeStageObj.commercial_clean_count}/${activeStageObj.item_count}`
                        : '—'}
                    </div>
                    <div className="nkg-stat-lbl">Commercial clean</div>
                  </div>
                </div>
              </div>

              {activeStageObj.lineage_note && (
                <div className="nkg-callout">
                  <strong>Pack lineage:</strong> {activeStageObj.lineage_note}
                </div>
              )}

              {(activeStageObj.papers_used.length > 0 || activeStageObj.tools_used.length > 0) && (
                <div className="nkg-meta-grid">
                  {activeStageObj.papers_used.length > 0 && (
                    <div className="nkg-meta-box">
                      <div className="nkg-meta-label">Papers &amp; ideas applied in Stage {activeStageObj.ordinal}</div>
                      <div className="nkg-tag-row">
                        {activeStageObj.papers_used.map((p) => (
                          <span key={p} className="nkg-tag is-paper">
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {activeStageObj.tools_used.length > 0 && (
                    <div className="nkg-meta-box">
                      <div className="nkg-meta-label">Open-source tools running Stage {activeStageObj.ordinal}</div>
                      <div className="nkg-tag-row">
                        {activeStageObj.tools_used.map((t) => (
                          <span key={t} className="nkg-tag is-tool">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeStageObj.builds.length > 0 && (
                <div className="nkg-builds-bar">
                  <span className="nkg-builds-kicker">Training packs:</span>
                  {activeStageObj.builds.map((b) => (
                    <span key={b.id} className="nkg-build-chip">
                      <code>{b.id}</code>
                      {b.name ? ` · ${b.name}` : ''}
                      {b.tokens ? ` · ${fmtCount(b.tokens)} tok` : ''}
                      {b.documents ? ` · ${fmtCount(b.documents)} items` : ''}
                      {b.sha256 ? ` · sha256:${b.sha256.slice(0, 10)}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <span className="nkc-kicker">
                Complete Charter v{DATA.version} union · Stages 1 through {DATA.summary.stage_count}
              </span>
              <h3 className="nkg-dossier-title">Every unique Library dataset across the foundation &amp; core pipeline</h3>
              <p className="nkg-dossier-what">
                All {DATA.summary.unique_library_items} unique sources across pretraining (2K, 4K, 8K and 4-bit
                practice), SFT v8 and polish, SimPO v7, and Dr. GRPO RLVR v6. Every item listed is cleared for
                commercial use under its open licence below.
              </p>
              <div className="nkg-licence-strip">
                {DATA.summary.licences.map((lic) => (
                  <button
                    key={lic.id}
                    type="button"
                    className={`nkg-lic-chip${licenceFilter === lic.id ? ' active' : ''}`}
                    onClick={() => setLicenceFilter(licenceFilter === lic.id ? 'all' : lic.id)}
                  >
                    {lic.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeStageObj && activeStageObj.item_count === 0 ? (
            <div className="nkg-skipped-box">
              Stage {activeStageObj.ordinal} was skipped during the finished Charter v{DATA.version} run, so no
              datasets or training packs were consumed here.
            </div>
          ) : (
            <>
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
                  <Select
                    className="nkc-select"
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
                  </Select>
                </label>

                <label className="nkg-select-wrap">
                  <span className="nkg-ctrl-lbl">Wing</span>
                  <Select
                    className="nkc-select"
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
                  </Select>
                </label>

                <div className="nkg-export-group">
                  <button type="button" className="nkc-preset-btn" onClick={exportCsv}>
                    Export CSV
                  </button>
                  <button type="button" className="nkc-preset-btn" onClick={exportJson}>
                    Export JSON
                  </button>
                </div>
              </div>

              <div className="nkg-table-meta">
                <span>
                  Showing <strong>{filteredRows.length}</strong> of {rawRows.length} library items
                  {activeStageObj
                    ? ` in Stage ${activeStageObj.ordinal}`
                    : ` across all ${DATA.summary.stage_count} stages`}
                  {activeStageObj && activeStageObj.ordinal <= 4
                    ? ' · token counts estimated from pack shares'
                    : activeStageObj && stageUsesPackCount
                      ? ' · counts from training pack'
                      : ''}
                </span>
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

              <div className="nkc-diff-table-wrap">
                <table className="nkc-diff-table nkg-table">
                  <thead>
                    <tr>
                      <th scope="col">Library item &amp; provenance</th>
                      <th scope="col">Wing</th>
                      {!activeStageObj && <th scope="col">Stages</th>}
                      <th scope="col" className="num">Share</th>
                      <th scope="col" className="num">Tokens</th>
                      <th scope="col" className="num">Docs / Pairs / Tasks</th>
                      <th scope="col">Licence &amp; commercial</th>
                      <th scope="col">Links</th>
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
                                <span className="nkg-lic-badge">
                                  {item.licence_label || item.licence_id || 'Open'}
                                </span>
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
            </>
          )}
        </div>
      </section>

      <footer className="nkg-footer">
        <p>
          <strong>Audit or fork the whole stack:</strong> Every line of Nothing Up’s engine, evaluator, WebGPU runner,
          and site is Apache-2.0 on{' '}
          <a href="https://github.com/Nothing-up" target="_blank" rel="noopener noreferrer">
            github.com/Nothing-up
          </a>
          .
        </p>
        <div className="nks-doors">
          <a className="nkc-btn-link primary" href="/giants?model=ned-kelly">Giants (Ned Kelly 100M)</a>
          <a className="nkc-btn-link" href="/giants?view=credits">32 Open-Source Credits</a>
          <a className="nkc-btn-link" href="/models/ned-kelly/testing">Testing &amp; scores</a>
          <a className="nkc-btn-link" href="/models/ned-kelly/leaderboard">Leaderboard (9–0)</a>
          <a className="nkc-btn-link" href="/models/ned-kelly/checkpoints">Checkpoints journey</a>
          <a className="nkc-btn-link" href="/models/ned-kelly">Spec and bake-off</a>
          <a className="nkc-btn-link" href="/library">Browse The Library</a>
        </div>
        <p className="nkg-stamp">
          Provenance snapshot for Charter v{DATA.version} (foundation of Charter v20 Op 7–0) · exported{' '}
          {DATA.generated_at.slice(0, 10)} from <code>library.corpus_build_audit</code> &amp; finished training packs.
        </p>
      </footer>
    </div>
  );
}
