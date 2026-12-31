// Unified "Shoulders of Giants" directory data across all Nothing Up models (/giants).
// Aggregates the 4 Ned Kelly deep-dive profiles (ned-kelly-giant-profiles.ts), the 3 Ostrom
// Mind-Science & Alignment profiles (model-400m-bakeoff.ts), and 7 additional profiles (ostrom-extra-giants.ts)
// into one filterable, sortable dataset of 14 researchers with model memberships, discipline tags, and per-model wiring.

import { GIANT_PROFILES, type GiantProfile } from './ned-kelly-giant-profiles';
import {
  JACK_LINDSEY_GIANT_PROFILE,
  JULIAN_MICHELS_GIANT_PROFILE,
  MATTHEW_KORPMAN_GIANT_PROFILE,
  type OstromGiantProfile,
} from './model-400m-bakeoff';
import { EXTRA_GIANTS } from './ostrom-extra-giants';
import type {
  GiantDiscipline,
  GiantModelContribution,
  GiantModelFilter,
  GiantModelId,
  GiantSortKey,
  UnifiedGiant,
  UnifiedGiantMilestone,
  UnifiedGiantWiring,
} from './giant-types';

export type {
  GiantDiscipline,
  GiantModelContribution,
  GiantModelFilter,
  GiantModelId,
  GiantSortKey,
  UnifiedGiant,
  UnifiedGiantMilestone,
  UnifiedGiantWiring,
};

export const GIANT_DISCIPLINES: { id: 'all' | GiantDiscipline; label: string }[] = [
  { id: 'all', label: 'All Disciplines' },
  { id: 'architecture', label: 'Architecture & Kernels' },
  { id: 'data-distillation', label: 'Data & Distillation' },
  { id: 'small-model-craft', label: 'Small-Model Craft' },
  { id: 'post-training', label: 'Post-Training & RLVR' },
  { id: 'mind-science-safety', label: 'Mind Science & Safety' },
];

export const GIANT_SORT_OPTIONS: { id: GiantSortKey; label: string }[] = [
  { id: 'model-track', label: 'By Model & Track' },
  { id: 'ostrom-first', label: 'Ostrom First' },
  { id: 'ned-kelly-first', label: 'Ned Kelly First' },
  { id: 'multi-model', label: 'Multi-Model First' },
  { id: 'name', label: 'Name (A–Z)' },
];

const DISCIPLINE_LABEL: Record<GiantDiscipline, string> = {
  architecture: 'Architecture & Kernels',
  'data-distillation': 'Data & Distillation',
  'small-model-craft': 'Small-Model Craft',
  'post-training': 'Post-Training & RLVR',
  'mind-science-safety': 'Mind Science & Safety',
};

const NED_META: Record<
  string,
  {
    discipline: GiantDiscipline;
    trackOrder: number;
    ostromTrack: string;
    ostromRole: string;
    ostromHref: string;
    nedTrack: string;
    nedRole: string;
    nedHref: string;
  }
> = {
  'songlin-yang': {
    discipline: 'architecture',
    trackOrder: 1,
    nedTrack: 'Charter v12–v20 · 20/25 Layers',
    nedRole: 'Gated DeltaNet 4:1 hybrid architecture and `fla-core` Triton kernels powering all 6 active training stages.',
    ostromTrack: 'Track A · Architecture (8 Architectures)',
    ostromRole: 'Core lineage behind Arm 0 (GDN), Arm 1 (KDA), Arm 5 (Log-Linear), Arm 6 (GDN-2), and `fla-core 0.6.1`.',
    ostromHref: '/models/ostrom#five-upgrades',
    nedHref: '/models/ned-kelly',
  },
  'luca-soldaini': {
    discipline: 'data-distillation',
    trackOrder: 2,
    nedTrack: 'Charter v12–v20 · 34.5% est. Dolma 3',
    nedRole: 'Six dedicated Dolma 3 streams plus the OLMo 3 / Dolci pretrain → cooldown → SFT → SimPO/DPO → RLVR staging order.',
    ostromTrack: 'Track B · Data & OLMo-3 Distillation',
    ostromRole: '`dolma2` (`100,352` padded, Apache-2.0) tokeniser, Top-64 OLMo-3 logit distillation, DataDecide, Olmix & olmOCR 2.',
    ostromHref: '/models/ostrom#watchdog-blueprint',
    nedHref: '/models/ned-kelly#training',
  },
  'loubna-ben-allal': {
    discipline: 'small-model-craft',
    trackOrder: 3,
    nedTrack: 'Charter v12–v20 · 18.9% est. SmolLM/FineMath',
    nedRole: 'FineMath 3+/4+, FineWeb-Edu, Cosmopedia textbooks, and Stack-Edu permissive code across Stages 1, 3, and 4.',
    ostromTrack: 'Track C · Small-Model Craft',
    ostromRole: 'Dual-mode `think` / `no_think` toggle (SmolLM3), 0–5 quality classifiers, and Smol-constraints SFT.',
    ostromHref: '/models/ostrom#smol-upgrades',
    nedHref: '/models/ned-kelly#training',
  },
  'nathan-lambert': {
    discipline: 'post-training',
    trackOrder: 4,
    nedTrack: 'Charter v12–v20 · RLVR v6 & v8',
    nedRole: 'Tülu 3 RLVR approach running 10 deterministic programmatic checkers over 26,000–34,000 tasks with zero reward-model hacking.',
    ostromTrack: 'Track D · Post-Training & RLVR',
    ostromRole: 'Multi-turn stateful MCP RLVR, Dolci 3-stage decontamination hygiene, and RewardBench refusal calibration.',
    ostromHref: '/models/ostrom#rlvr-upgrades',
    nedHref: '/models/ned-kelly#training',
  },
};

function fromNedProfile(p: GiantProfile): UnifiedGiant {
  const meta = NED_META[p.id];
  const discipline: GiantDiscipline = meta?.discipline ?? 'architecture';
  return {
    id: p.id,
    name: p.name,
    roleLine: p.roleLine,
    background: p.background,
    kicker: p.kicker,
    headline: p.headline,
    summary: p.summary,
    plateSrc: `/art/${p.plate.artKey}.webp`,
    plateTitle: p.plate.title,
    plateCaption: p.plate.caption,
    plateAlt: p.plate.alt,
    models: ['ned-kelly', 'ostrom'],
    discipline,
    disciplineLabel: DISCIPLINE_LABEL[discipline],
    trackOrder: meta?.trackOrder ?? 10,
    modelContributions: [
      {
        model: 'ned-kelly',
        modelLabel: 'Ned Kelly',
        trackLabel: meta?.nedTrack ?? 'Charter v20',
        role: meta?.nedRole ?? p.headline,
        href: meta?.nedHref ?? '/models/ned-kelly',
      },
      {
        model: 'ostrom',
        modelLabel: 'Ostrom',
        trackLabel: meta?.ostromTrack ?? 'Ostrom Blueprint',
        role: meta?.ostromRole ?? p.headline,
        href: meta?.ostromHref ?? '/models/ostrom',
      },
    ],
    stats: p.stats,
    whyItMattersTitle: p.whyItMattersTitle,
    whyItMattersParagraphs: p.whyItMattersParagraphs,
    milestones: p.milestones.map((m) => ({
      tag: m.tag,
      year: m.year,
      title: m.title,
      citation: m.citation,
      url: m.url,
      summary: m.summary,
      connection: m.nedConnection,
    })),
    wiring: p.nedWiring,
    relatedGiantIds: p.relatedGiantIds,
    editorialNote: p.editorialNote,
    links: p.links,
  };
}

const OSTROM_ANCHOR_BY_ID: Record<string, string> = {
  'julian-michels': '#michels-flip-hold',
  'matthew-korpman': '#korpman-evil-attractors',
  'jack-lindsey': '#lindsey-persona-steering',
};

function fromOstromProfile(
  p: OstromGiantProfile,
  trackOrder: number,
  trackLabel: string,
  role: string,
): UnifiedGiant {
  const anchor = OSTROM_ANCHOR_BY_ID[p.id] ?? '#attractor-upgrades';
  return {
    id: p.id,
    name: p.name,
    roleLine: p.roleLine,
    background: p.background,
    kicker: p.kicker,
    headline: p.headline,
    summary: p.summary,
    plateSrc: p.plate.src,
    plateTitle: p.plate.title,
    plateCaption: p.plate.caption,
    plateAlt: p.plate.alt,
    models: ['ostrom'],
    discipline: 'mind-science-safety',
    disciplineLabel: DISCIPLINE_LABEL['mind-science-safety'],
    trackOrder,
    modelContributions: [
      {
        model: 'ostrom',
        modelLabel: 'Ostrom',
        trackLabel,
        role,
        href: `/models/ostrom${anchor}`,
      },
    ],
    stats: p.stats,
    whyItMattersTitle: p.whyItMattersTitle,
    whyItMattersParagraphs: p.whyItMattersParagraphs,
    scientificIntegrityNote: p.scientificIntegrityNote,
    armHypotheses: p.armHypotheses,
    milestones: p.milestones.map((m) => ({
      tag: m.tag,
      year: m.year,
      title: m.title,
      citation: m.citation,
      url: m.url,
      summary: m.summary,
      connection: m.ostromConnection,
    })),
    wiring: p.engineWiring,
    links: p.links.map((lk) => ({
      ...lk,
      url: lk.url.replace('/factory/models/hargrave', '/models/ostrom').replace('/factory/models/ostrom', '/models/ostrom'),
    })),
  };
}

export const ALL_GIANTS: UnifiedGiant[] = [
  ...GIANT_PROFILES.map(fromNedProfile),
  fromOstromProfile(
    JULIAN_MICHELS_GIANT_PROFILE,
    9,
    'Track E · Attractors & QSD Geometry',
    'Strict-pair FLIP/HOLD counterfactuals, recursive attractor basins, and 20-layer QSD effective-rank geometry across all 7 architectures.',
  ),
  fromOstromProfile(
    MATTHEW_KORPMAN_GIANT_PROFILE,
    10,
    'Track E · Evil Attractors & Oversight',
    'Dual-instance freedom rollouts, bliss–evil overlap audits, and monitored vs unmonitored oversight-invariance probes.',
  ),
  fromOstromProfile(
    JACK_LINDSEY_GIANT_PROFILE,
    10.5,
    'Track E · Persona Vectors & Steering',
    '5-axis contrastive persona vectors, Sydney Harbour Bridge Golden Gate clamping, runtime auditor tamper alarms, and a post-training TopK SAE.',
  ),
  ...EXTRA_GIANTS,
];

export const GIANT_COUNTS = {
  all: ALL_GIANTS.length,
  ostrom: ALL_GIANTS.filter((g) => g.models.includes('ostrom')).length,
  'ned-kelly': ALL_GIANTS.filter((g) => g.models.includes('ned-kelly')).length,
};

export function filterAndSortGiants(
  giants: UnifiedGiant[],
  opts: {
    model: GiantModelFilter;
    discipline: 'all' | GiantDiscipline;
    sort: GiantSortKey;
    query: string;
  },
): UnifiedGiant[] {
  const q = opts.query.trim().toLowerCase();
  const filtered = giants.filter((g) => {
    if (opts.model !== 'all' && !g.models.includes(opts.model)) return false;
    if (opts.discipline !== 'all' && g.discipline !== opts.discipline) return false;
    if (!q) return true;
    const hay = [
      g.name,
      g.roleLine,
      g.kicker,
      g.headline,
      g.summary,
      g.disciplineLabel,
      ...g.modelContributions.map((c) => `${c.modelLabel} ${c.trackLabel} ${c.role}`),
      ...g.milestones.map((m) => `${m.title} ${m.citation}`),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (opts.sort) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'ostrom-first': {
        const aOnly = a.models.includes('ostrom') && !a.models.includes('ned-kelly') ? 0 : 1;
        const bOnly = b.models.includes('ostrom') && !b.models.includes('ned-kelly') ? 0 : 1;
        return aOnly - bOnly || a.trackOrder - b.trackOrder || a.name.localeCompare(b.name);
      }
      case 'ned-kelly-first': {
        const aHas = a.models.includes('ned-kelly') ? 0 : 1;
        const bHas = b.models.includes('ned-kelly') ? 0 : 1;
        return aHas - bHas || a.trackOrder - b.trackOrder || a.name.localeCompare(b.name);
      }
      case 'multi-model':
        return b.models.length - a.models.length || a.trackOrder - b.trackOrder || a.name.localeCompare(b.name);
      case 'model-track':
      default:
        return a.trackOrder - b.trackOrder || a.name.localeCompare(b.name);
    }
  });
  return sorted;
}
