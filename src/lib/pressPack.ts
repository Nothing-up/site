import packData from '@/data/press-pack.json';

export interface Fact {
  k: string;
  v: string;
}

export interface PressCard {
  key: string;
  slug: string;
  href: string;
  kicker: string;
  title: string;
  summary: string;
  tag: string;
}

export interface ShipSummary {
  key: string;
  name: string;
  status: string;
  role: string;
  params: string;
  href: string;
  cta_label?: string;
  summary: string;
  highlights: string[];
  specs: Fact[];
}

export interface SafetyComparisonRow {
  model: string;
  params: string;
  score: string;
  items: string;
  note: string;
}

export interface StepItem {
  step: string;
  title: string;
  detail: string;
}

export interface ProgramItem {
  name: string;
  href: string;
  summary: string;
}

export interface PressPack {
  title: string;
  version: string;
  built: string;
  contact_email: string;
  subject: string;
  summary: string;
  boilerplate: string;
  cards: PressCard[];
  charter: {
    title: string;
    subtitle: string;
    overview: string;
    articles: Array<{ n: string; title: string; summary: string }>;
    safety_intro: string;
    safety_features: Array<{ name: string; detail: string }>;
    programs: ProgramItem[];
    people: { heading: string; body: string; media_note: string; email: string };
    facts: Fact[];
  };
  models: {
    title: string;
    subtitle: string;
    intro: string;
    ships: ShipSummary[];
    safety_intro: string;
    safety_comparison: SafetyComparisonRow[];
  };
  factory: {
    title: string;
    subtitle: string;
    href: string;
    overview: string;
    status_note: string;
    how_it_works: StepItem[];
    licensing: { heading: string; body: string };
    facts: Fact[];
  };
  risk_australia: {
    title: string;
    subtitle: string;
    href: string;
    insights_href: string;
    insights_note: string;
    overview: string;
    scenarios_note: string;
    grounding: Fact[];
    how_to_play: StepItem[];
    victory: string[];
    defeat: string[];
    replay_note: string;
  };
  links: Array<{ label: string; href: string; note?: string }>;
}

export const PACK = packData as unknown as PressPack;
