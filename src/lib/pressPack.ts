import packData from '@/data/press-pack.json';

export interface Fact {
  k: string;
  v: string;
}

export interface EmbargoInfo {
  date_aedt: string;
  date_utc: string;
  hf_repo: string;
  status_note: string;
  interview_note: string;
}

export interface GlanceItem {
  value: string;
  label: string;
  detail: string;
}

export interface PressCard {
  key: string;
  slug: string;
  href: string;
  kicker: string;
  title: string;
  summary: string;
  tag: string;
  image?: string;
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

export interface LinkItem {
  label: string;
  href: string;
  note?: string;
}

export interface MediaAsset {
  title: string;
  href: string;
  filename: string;
  caption: string;
  usage: string;
  fit?: 'cover' | 'contain';
}

export interface MediaQuote {
  topic: string;
  text: string;
  attribution: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface PressPack {
  title: string;
  version: string;
  built: string;
  contact_email: string;
  subject: string;
  summary: string;
  boilerplate: string;
  embargo: EmbargoInfo;
  at_a_glance: GlanceItem[];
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
    receipt_links: LinkItem[];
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
  media_kit: {
    title: string;
    subtitle: string;
    editorial_licence: string;
    assets: MediaAsset[];
    quotes: MediaQuote[];
    faq: FaqItem[];
    verification_links: LinkItem[];
  };
  verify_summary?: {
    title: string;
    calculator_href: string;
    ledger_href: string;
    headline: string;
    methodology: string;
    source_urls: Array<{ label: string; href: string }>;
    fact_check: string[];
  };
  links: LinkItem[];
}

export const PACK = packData as unknown as PressPack;
