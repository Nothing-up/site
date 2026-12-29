// Shared type definitions for the unified "Shoulders of Giants" directory (/giants).
// Lives in a leaf module so both all-giants.ts and hargrave-extra-giants.ts share types with zero cycle.

import type { GiantArmHypothesis } from './model-400m-bakeoff';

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
