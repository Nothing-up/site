// Unified "Shoulders of Giants" directory data across all Nothing Up models (/giants).
// Aggregates the 4 Ned Kelly 100M deep-dive profiles (ned-kelly-giant-profiles.ts), the 3 Hargrave 333M
// Mind-Science & Alignment profiles (model-400m-bakeoff.ts), and 7 additional profiles (hargrave-extra-giants.ts)
// into one filterable, sortable dataset of 14 researchers with model memberships, discipline tags, and per-model wiring.

import { GIANT_PROFILES, type GiantProfile } from './ned-kelly-giant-profiles';
import {
  JACK_LINDSEY_GIANT_PROFILE,
  JULIAN_MICHELS_GIANT_PROFILE,
  MATTHEW_KORPMAN_GIANT_PROFILE,
  type GiantArmHypothesis,
  type HargraveGiantProfile,
} from './model-400m-bakeoff';
import { EXTRA_GIANTS } from './hargrave-extra-giants';

export type GiantModelId = 'ned-kelly' | 'hargrave';
export type GiantModelFilter = 'all' | GiantModelId;

export type GiantDiscipline =
  | 'architecture'
  | 'data-distillation'
  | 'small-model-craft'
  | 'post-training'
  | 'mind-science-safety';

export type GiantSortKey =
  | 'model-track'
  | 'hargrave-first'
  | 'ned-kelly-first'
  | 'multi-model'
  | 'name';

export interface GiantModelContribution {
  model: GiantModelId;
  modelLabel: string;
  trackLabel: string;
  role: string;
  href: string;
}

export interface UnifiedGiantMilestone {
  tag: string;
  year: string;
  title: string;
  citation: string;
  url: string;
  summary: string;
  connection: string;
}

export interface UnifiedGiantWiring {
  title: string;
  spec: string;
  detail: string;
}

export interface UnifiedGiant {
  id: string;
  name: string;
  roleLine: string;
  background?: string;
  kicker: string;
  headline: string;
  summary: string;
  plateSrc: string;
  plateTitle: string;
  plateCaption: string;
  plateAlt: string;
  models: GiantModelId[];
  discipline: GiantDiscipline;
  disciplineLabel: string;
  trackOrder: number;
  modelContributions: GiantModelContribution[];
  stats: { value: string; label: string; detail: string }[];
  whyItMattersTitle: string;
  whyItMattersParagraphs: string[];
  scientificIntegrityNote?: string;
  armHypotheses?: GiantArmHypothesis[];
  milestones: UnifiedGiantMilestone[];
  wiring: UnifiedGiantWiring[];
  relatedGiantIds?: string[];
  editorialNote?: string;
  links: { label: string; url: string }[];
}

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
  { id: 'hargrave-first', label: 'Hargrave First' },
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
    hargraveTrack: string;
    hargraveRole: string;
    hargraveHref: string;
    nedTrack: string;
    nedRole: string;
    nedHref: string;
  }
> = {
  'songlin-yang': {
    discipline: 'architecture',
    trackOrder: 1,
    nedTrack: 'Charter v12–v20 · 20/25 Layers',
    nedRole: 'Gated DeltaNet 4:1 hybrid hull and `fla-core` Triton kernels powering all 6 active training stages.',
    hargraveTrack: 'Track A · Architecture (8 Hulls)',
    hargraveRole: 'Core lineage behind Arm 0 (GDN), Arm 1 (KDA), Arm 5 (Log-Linear), Arm 6 (GDN-2), and `fla-core 0.6.1`.',
    hargraveHref: '/models/hargrave#five-upgrades',
    nedHref: '/models/ned-kelly',
  },
  'luca-soldaini': {
    discipline: 'data-distillation',
    trackOrder: 2,
    nedTrack: 'Charter v12–v20 · 34.5% est. Dolma 3',
    nedRole: 'Six dedicated Dolma 3 streams plus the OLMo 3 / Dolci pretrain → cooldown → SFT → SimPO/DPO → RLVR staging order.',
    hargraveTrack: 'Track B · Data & OLMo-3 Distillation',
    hargraveRole: '`dolma2` (`100,352` padded, Apache-2.0) tokenizer, Top-64 OLMo-3 logit distillation, DataDecide, Olmix & olmOCR 2.',
    hargraveHref: '/models/hargrave#four-model-family',
    nedHref: '/models/ned-kelly#training',
  },
  'loubna-ben-allal': {
    discipline: 'small-model-craft',
    trackOrder: 3,
    nedTrack: 'Charter v12–v20 · 18.9% est. SmolLM/FineMath',
    nedRole: 'FineMath 3+/4+, FineWeb-Edu, Cosmopedia textbooks, and Stack-Edu permissive code across Stages 1, 3, and 4.',
    hargraveTrack: 'Track C · Small-Model Craft',
    hargraveRole: 'Dual-mode `think` / `no_think` toggle (SmolLM3), 0–5 quality classifiers, and Smol-constraints SFT.',
    hargraveHref: '/models/hargrave#smol-upgrades',
    nedHref: '/models/ned-kelly#training',
  },
  'nathan-lambert': {
    discipline: 'post-training',
    trackOrder: 4,
    nedTrack: 'Charter v12–v20 · RLVR v6 & v8',
    nedRole: 'Tülu 3 RLVR paradigm running 10 deterministic programmatic checkers over 26,000–34,000 tasks with zero reward-model hacking.',
    hargraveTrack: 'Track D · Post-Training & RLVR',
    hargraveRole: 'Multi-turn stateful MCP RLVR, Dolci 3-stage decontamination hygiene, and RewardBench refusal calibration.',
    hargraveHref: '/models/hargrave#rlvr-upgrades',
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
    models: ['ned-kelly', 'hargrave'],
    discipline,
    disciplineLabel: DISCIPLINE_LABEL[discipline],
    trackOrder: meta?.trackOrder ?? 10,
    modelContributions: [
      {
        model: 'ned-kelly',
        modelLabel: 'Ned Kelly 100M',
        trackLabel: meta?.nedTrack ?? 'Charter v20',
        role: meta?.nedRole ?? p.headline,
        href: meta?.nedHref ?? '/models/ned-kelly',
      },
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel: meta?.hargraveTrack ?? 'Hargrave Blueprint',
        role: meta?.hargraveRole ?? p.headline,
        href: meta?.hargraveHref ?? '/models/hargrave',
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

const HARGRAVE_ANCHOR_BY_ID: Record<string, string> = {
  'julian-michels': '#michels-flip-hold',
  'matthew-korpman': '#korpman-evil-attractors',
  'jack-lindsey': '#lindsey-persona-steering',
};

function fromHargraveProfile(
  p: HargraveGiantProfile,
  trackOrder: number,
  trackLabel: string,
  role: string,
): UnifiedGiant {
  const anchor = HARGRAVE_ANCHOR_BY_ID[p.id] ?? '#attractor-upgrades';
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
    models: ['hargrave'],
    discipline: 'mind-science-safety',
    disciplineLabel: DISCIPLINE_LABEL['mind-science-safety'],
    trackOrder,
    modelContributions: [
      {
        model: 'hargrave',
        modelLabel: 'Hargrave 333M',
        trackLabel,
        role,
        href: `/models/hargrave${anchor}`,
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
      connection: m.hargraveConnection,
    })),
    wiring: p.engineWiring,
    links: p.links.map((lk) => ({
      ...lk,
      url: lk.url.replace('/factory/models/hargrave', '/models/hargrave'),
    })),
  };
}

export const ALL_GIANTS: UnifiedGiant[] = [
  ...GIANT_PROFILES.map(fromNedProfile),
  fromHargraveProfile(
    JULIAN_MICHELS_GIANT_PROFILE,
    9,
    'Track E · Attractors & QSD Geometry',
    'Strict-pair FLIP/HOLD counterfactuals, recursive attractor basins, and 20-layer QSD effective-rank geometry across all 7 hulls.',
  ),
  fromHargraveProfile(
    MATTHEW_KORPMAN_GIANT_PROFILE,
    10,
    'Track E · Evil Attractors & Oversight',
    'Dual-instance freedom rollouts, bliss–evil overlap audits, and monitored vs unmonitored oversight-invariance probes.',
  ),
  fromHargraveProfile(
    JACK_LINDSEY_GIANT_PROFILE,
    10.5,
    'Track E · Persona Vectors & Steering',
    '5-axis contrastive persona vectors, Sydney Harbour Bridge Golden Gate clamping, and Channel B layer steering.',
  ),
  ...EXTRA_GIANTS,
];

export const GIANT_COUNTS = {
  all: ALL_GIANTS.length,
  hargrave: ALL_GIANTS.filter((g) => g.models.includes('hargrave')).length,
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
      case 'hargrave-first': {
        const aOnly = a.models.includes('hargrave') && !a.models.includes('ned-kelly') ? 0 : 1;
        const bOnly = b.models.includes('hargrave') && !b.models.includes('ned-kelly') ? 0 : 1;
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
