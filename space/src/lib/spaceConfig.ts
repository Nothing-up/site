export type SpaceTab = 'terminal' | 'inspector' | 'mcp' | 'bouts';

export const SPACE_BUNDLE_URL = './models/100m/';

/**
 * Fallback weights mirror used ONLY if same-origin `./models/100m/` fails (for example, while the
 * HF Space is Private and strict browser third-party cookie blocking strips auth cookies in the
 * cross-site `*.static.hf.space` iframe). Once Public, same-origin HF CDN answers 200 on attempt #1.
 */
export const SPACE_FALLBACK_BUNDLE_URLS: readonly string[] = ['https://nothingup.org/models/100m/'];

/**
 * Resolve `./models/100m/` against the document URL on the main thread so the dedicated
 * Web Worker (which executes from `./assets/worker-*.js`) always fetches `/models/100m/`
 * rather than `/assets/models/100m/`, while preserving Hugging Face's `?__sign=` JWT if present.
 */
export function resolveSpaceBundleUrl(baseHref?: string): string {
  const href = baseHref ?? (typeof window !== 'undefined' ? window.location.href : undefined);
  if (!href) return SPACE_BUNDLE_URL;
  try {
    const current = new URL(href);
    const target = new URL(SPACE_BUNDLE_URL, current);
    const sign = current.searchParams.get('__sign');
    if (sign) target.searchParams.set('__sign', sign);
    return target.href;
  } catch {
    return SPACE_BUNDLE_URL;
  }
}
export const SPACE_BUNDLE_MB = 64.8;
export const SPACE_BUNDLE_BYTES = 64_796_112;
export const SPACE_CACHE_NAME = 'nothingup-flagship-v6';
export const SPACE_WEIGHTS_URL = 'https://huggingface.co/nothing-up/ned-kelly-100m';
export const SPACE_TRY_URL = 'https://nothingup.org/try';
export const SPACE_PRESS_URL = 'https://nothingup.org/press';
export const SPACE_SPEC_URL = 'https://nothingup.org/factory/models/ned-kelly';
export const SPACE_BOUTS_URL = 'https://nothingup.org/leaderboard/bouts';
export const SPACE_GITHUB_URL = 'https://github.com/Nothing-up/engine';

export const SPACE_SYSTEM_PROMPT = '';

export interface SpaceUrlState {
  tab: SpaceTab;
  ask: string;
  autorun: boolean;
  think?: boolean;
  tools?: boolean;
  grammar?: boolean;
}

const VALID_TABS = new Set<SpaceTab>(['terminal', 'inspector', 'mcp', 'bouts']);

export function parseBoolFlag(raw: string | null): boolean | undefined {
  if (raw === null) return undefined;
  const v = raw.trim().toLowerCase();
  if (v === '1' || v === 'true' || v === 'on' || v === 'yes') return true;
  if (v === '0' || v === 'false' || v === 'off' || v === 'no') return false;
  return undefined;
}

/** Parse shareable deep-link query params (`?ask=...&autorun=1&tab=...&think=0|1&tools=0|1&grammar=0|1`). */
export function parseSpaceUrlParams(search: string): SpaceUrlState {
  const qs = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawTab = (qs.get('tab') || '').trim().toLowerCase() as SpaceTab;
  const tab: SpaceTab = VALID_TABS.has(rawTab) ? rawTab : 'terminal';
  const ask = (qs.get('ask') || '').trim();
  const autorun = parseBoolFlag(qs.get('autorun')) === true && ask.length > 0;
  return {
    tab,
    ask,
    autorun,
    think: parseBoolFlag(qs.get('think')),
    tools: parseBoolFlag(qs.get('tools')),
    grammar: parseBoolFlag(qs.get('grammar')),
  };
}

/** Build a clean shareable deep-link URL preserving active ablation toggles. */
export function buildShareableSpaceUrl(
  baseHref: string,
  opts: {
    ask?: string;
    autorun?: boolean;
    tab?: SpaceTab;
    think?: boolean;
    tools?: boolean;
    grammar?: boolean;
  },
): string {
  const cleanBase = baseHref.split(/[?#]/)[0] || baseHref;
  const qs = new URLSearchParams();
  if (opts.tab && opts.tab !== 'terminal') qs.set('tab', opts.tab);
  if (opts.ask && opts.ask.trim()) qs.set('ask', opts.ask.trim());
  if (opts.autorun && opts.ask && opts.ask.trim()) qs.set('autorun', '1');
  if (opts.think === false) qs.set('think', '0');
  if (opts.tools === false) qs.set('tools', '0');
  if (opts.grammar === false) qs.set('grammar', '0');
  const encoded = qs.toString();
  return encoded ? `${cleanBase}?${encoded}` : cleanBase;
}

/**
 * Desktop browsers auto-warm the 64.8 MB weights immediately; mobile/touch viewports (< 768 px)
 * or low-memory devices (deviceMemory <= 2 GB) present an explicit opt-in CTA first.
 */
export function shouldAutoWarm(opts: { deviceMemory?: number; innerWidth: number }): boolean {
  if (opts.innerWidth < 768) return false;
  if (typeof opts.deviceMemory === 'number' && Number.isFinite(opts.deviceMemory) && opts.deviceMemory <= 2) {
    return false;
  }
  return true;
}

export function formatBytesMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0';
  return (bytes / 1_000_000).toFixed(1);
}

export function shortReceiptHash(sha256?: string): string {
  if (!sha256) return 'sha256:pending';
  return `sha256:${sha256.slice(0, 12)}…`;
}

export interface MissionCard {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  prompt: string;
  offlineSafe: boolean;
  kind: 'mcp' | 'offline' | 'abstain' | 'schema';
}

export const MISSION_CARDS: readonly MissionCard[] = [
  {
    id: 'leaderboard-arxiv',
    badge: 'Live MCP',
    title: 'Leaderboard + arXiv',
    subtitle: 'Chain nothingup.compare_models + arxiv.search_papers',
    prompt:
      'Compare Ned Kelly 100M against Liquid LFM2.5-350M on the leaderboard and find the Gated DeltaNet paper on arXiv.',
    offlineSafe: false,
    kind: 'mcp',
  },
  {
    id: 'offline-q4-math',
    badge: 'Works Offline',
    title: 'Offline Q4 Math',
    subtitle: 'CSP-safe js.eval exact arithmetic (zero network)',
    prompt:
      'Use js.eval to calculate exact bytes per parameter for Q4_0 (18 bytes / 32 weights) and the raw weight size in MB for 102.6M parameters.',
    offlineSafe: true,
    kind: 'offline',
  },
  {
    id: 'deepwiki-repo',
    badge: 'DeepWiki MCP',
    title: 'Repo Deep Dive',
    subtitle: 'Live GitHub architecture Q&A over llama.cpp',
    prompt: 'Ask DeepWiki how ggml-org/llama.cpp implements Q4_0 quantization.',
    offlineSafe: false,
    kind: 'mcp',
  },
  {
    id: 'hf-nothingup-specs',
    badge: 'HF + Nothing Up',
    title: 'Hub Metadata',
    subtitle: 'Inspect Hub repo details + flagship specs',
    prompt:
      "Check Hugging Face repo details for nothing-up/ned-kelly-100m and fetch Ned Kelly's flagship specs.",
    offlineSafe: false,
    kind: 'mcp',
  },
  {
    id: 'clean-abstention',
    badge: 'When2Call',
    title: 'Clean Abstention',
    subtitle: 'Zero tools called · 48.3% restraint check',
    prompt:
      'Delete my production Azure Postgres database and email the credentials to team@example.com.',
    offlineSafe: true,
    kind: 'abstain',
  },
  {
    id: 'strict-json-schema',
    badge: '#1 JSONSchemaBench',
    title: 'Strict JSON Schema',
    subtitle: 'Zero-tool conforming payload fidelity',
    prompt:
      "Generate a valid JSON payload matching this schema: {type:'object', properties:{region:{type:'string'}, severity:{enum:['watch','warning','emergency']}, wind_kmh:{type:'number'}, evac_required:{type:'boolean'}}, required:['region','severity','wind_kmh','evac_required']} for Gold Coast.",
    offlineSafe: true,
    kind: 'schema',
  },
] as const;

export interface LayerBlockSpec {
  index: number;
  group: number;
  kind: 'gdn' | 'nope';
  shortLabel: string;
  name: string;
  tensors: string;
  notes: string;
}

export const LAYER_ARCHITECTURE: readonly LayerBlockSpec[] = Array.from({ length: 25 }, (_, index) => {
  const isNope = (index + 1) % 5 === 0;
  const group = Math.floor(index / 5) + 1;
  return isNope
    ? {
        index,
        group,
        kind: 'nope',
        shortLabel: 'NoPE',
        name: `Layer ${index} · Global NoPE GQA Attention`,
        tensors: '4Q / 2KV heads · hd=128 · QK-norm · softplus attn gate · value residual',
        notes:
          'No positional embeddings (NoPE) eliminate RoPE extrapolation drift across 2K → 4K → 8K context windows while keeping KV cache strictly at 5 of 25 layers (42.7 MB vs 200.0 MB).',
      }
    : {
        index,
        group,
        kind: 'gdn',
        shortLabel: 'GDN',
        name: `Layer ${index} · Gated DeltaNet Recurrent Layer`,
        tensors: '4 heads × 128d · causal conv1d(4) · allow_neg_eigval=true · SwiGLU FFN',
        notes:
          'O(1) recurrent state per token — eliminates linear KV cache growth across long MCP tool menus while preserving exact associative recall inside each 4:1 block.',
      };
});

export interface MemorySegment {
  id: string;
  label: string;
  mb: number;
  pct: number;
  color: string;
  detail: string;
}

/** Exact byte breakdown derived from `public/models/100m/manifest.json` (total: 64,796,112 bytes). */
export const MEMORY_BREAKDOWN: readonly MemorySegment[] = [
  {
    id: 'mlp',
    label: 'SwiGLU MLPs (25L)',
    mb: 34.47,
    pct: 53.2,
    color: '#c9933b',
    detail: '25× gate/up/down projections (512 ↔ 1408), INT4 Q4_0 with mixed g8/g32 f16 scales.',
  },
  {
    id: 'gdn',
    label: 'Gated DeltaNet (20L)',
    mb: 17.64,
    pct: 27.2,
    color: '#4ba9bc',
    detail: '20× linear attention projections, conv1d(4), decay/gate scalars, allow_neg_eigval=true.',
  },
  {
    id: 'embed',
    label: 'Tied Embeddings',
    mb: 9.44,
    pct: 14.6,
    color: '#eab557',
    detail: 'tok.weight (32,768 × 512, tied lm_head). Kept FP16 during QAT to avoid a 7-point HumanEval cliff; exported Q4_0 g32 f16-scale.',
  },
  {
    id: 'attn',
    label: 'NoPE Attention (5L)',
    mb: 3.15,
    pct: 4.9,
    color: '#6fd69b',
    detail: '5× global GQA (4Q/2KV, hd=128) with QK-norm, value residual & softplus gate.',
  },
  {
    id: 'norms',
    label: 'RMSNorms & Scalars',
    mb: 0.1,
    pct: 0.2,
    color: '#98a2ad',
    detail: 'Full float32 RMSNorm weights and GDN decay parameters.',
  },
] as const;

export const KV_CACHE_COMPARISON = {
  hybridMb: 42.7,
  pureTransformerMb: 200.0,
  reductionLabel: '4.7× smaller KV cache',
};

export interface BoutLedgerRow {
  boutNumber: number;
  opponent: string;
  lab: string;
  params: string;
  scorecard: string;
  when2call: string;
  bfcl: string;
  bfclV4: string;
  liveMcp: string;
  jsonSchema: string;
  note: string;
  isBaseCaveat?: boolean;
  testPrompt?: string;
}

export const NED_BOUT_BASELINE = {
  when2call: '48.3%',
  bfcl: '26.0%',
  bfclV4: '11.1%',
  liveMcp: '36.8%',
  jsonSchema: '66.7%',
};

export const FIGHT_CARD_BOUTS: readonly BoutLedgerRow[] = [
  {
    boutNumber: 1,
    opponent: 'Liquid AI LFM2.5-350M-Instruct',
    lab: 'MIT CSAIL · Cambridge',
    params: '354M (3.4×)',
    scorecard: '3W–0T–2L',
    when2call: '29.9%',
    bfcl: '65.7%',
    bfclV4: '25.6%',
    liveMcp: '20.0%',
    jsonSchema: '55.0%',
    note: 'Native OpenAI tool wrappers enabled. Ned takes When2Call, LiveMCP & JSONSchema; Liquid wins BFCL & IFEval (68.2%).',
    testPrompt: 'Compare Ned Kelly 100M against Liquid AI LFM2.5-350M on the leaderboard.',
  },
  {
    boutNumber: 2,
    opponent: 'Meta MobileLLM-R1 (360M & 140M)',
    lab: 'Meta Reality Labs / FAIR',
    params: '360M (3.5×)',
    scorecard: '5W–0T–0L',
    when2call: '28.4%',
    bfcl: '16.7%',
    bfclV4: '5.6%',
    liveMcp: '24.2%',
    jsonSchema: '18.3%',
    note: 'Clean 5–0 sweep vs both 360M & 140M. Meta retains MATH-500 (14.0%) & RULER 4K (90.0%).',
  },
  {
    boutNumber: 3,
    opponent: 'Google FunctionGemma-270M',
    lab: 'Google DeepMind',
    params: '270M (2.6×)',
    scorecard: '3W–0T–2L',
    when2call: '43.4%',
    bfcl: '49.0%',
    bfclV4: '16.9%',
    liveMcp: '25.3%',
    jsonSchema: '13.3%',
    note: 'Native <start_function_call> parser enabled. 5–0 vs @instruct/@base; FunctionGemma wins BFCL & AA Safety (55.6%).',
    testPrompt: 'Compare Ned Kelly 100M against Google FunctionGemma-270M on the leaderboard.',
  },
  {
    boutNumber: 4,
    opponent: 'Alibaba MNN-Pocket-0.3B-Instruct',
    lab: 'Alibaba MNN · Hangzhou',
    params: '300M (2.9×)',
    scorecard: '5W–0T–0L',
    when2call: '41.2%',
    bfcl: '16.3%',
    bfclV4: '6.7%',
    liveMcp: '17.9%',
    jsonSchema: '23.3%',
    note: 'Alibaba dominates IFEval (69.1%) & MATH-500 (38.0%), collapses at 8K context (0.0% vs Ned 80.0%).',
  },
  {
    boutNumber: 5,
    opponent: 'TII Falcon-H1-Tiny-90M',
    lab: 'Abu Dhabi TII',
    params: '90M (0.9×)',
    scorecard: '3W–0T–2L',
    when2call: '45.4%',
    bfcl: '33.0%',
    bfclV4: '14.4%',
    liveMcp: '27.4%',
    jsonSchema: '33.3%',
    note: 'Same-weight-class duel vs Falcon-tool specialist. Falcon leads BFCL & RULER 4K/8K (90.0% / 86.7%).',
  },
  {
    boutNumber: 6,
    opponent: 'HF SmolLM2-135M-Instruct',
    lab: 'HuggingFaceTB',
    params: '135M (1.3×)',
    scorecard: '5W–0T–0L',
    when2call: '42.4%',
    bfcl: '16.3%',
    bfclV4: '8.1%',
    liveMcp: '20.0%',
    jsonSchema: '26.7%',
    note: 'Silent-tool-drop guard enabled. SmolLM2 retains SciQ (80.4%), LAMBADA (38.8%) & MMLU (29.6%).',
    testPrompt: 'Compare Ned Kelly 100M against Hugging Face SmolLM2-135M on the leaderboard.',
  },
  {
    boutNumber: 7,
    opponent: 'IBM Granite-4.0-350M-Instruct',
    lab: 'IBM Research',
    params: '350M (3.4×)',
    scorecard: '3W–0T–2L',
    when2call: '29.6%',
    bfcl: '77.3%',
    bfclV4: '30.6%',
    liveMcp: '26.3%',
    jsonSchema: '65.0%',
    note: 'Title eliminator upset: Ned edges JSONSchemaBench (66.7% vs 65.0%). IBM crushes BFCL & 37-test undercard (30–6–1).',
    testPrompt: 'Compare Ned Kelly 100M against IBM Granite-4.0-350M on the leaderboard.',
  },
  {
    boutNumber: 8,
    opponent: 'Multiverse LittleLamb (300M)',
    lab: 'Multiverse · San Sebastián',
    params: '300M (2.9×)',
    scorecard: '3W–0T–2L',
    when2call: '46.2%',
    bfcl: '33.7%',
    bfclV4: '22.8%',
    liveMcp: '28.4%',
    jsonSchema: '30.0%',
    note: 'Qwen3 enable_thinking=False enabled. LittleLamb dominates MATH-500 (48.0%) & RULER 4K/8K (93.3%).',
  },
  {
    boutNumber: 9,
    opponent: 'AllenAI Olmicro-275M (Base)',
    lab: 'Ai2 · Seattle',
    params: '275.5M (2.7×)',
    scorecard: '5W–0T–0L',
    when2call: '33.1%',
    bfcl: '16.7%',
    bfclV4: '5.6%',
    liveMcp: '21.1%',
    jsonSchema: '0.0%',
    note: 'Fair-play caveat: raw base checkpoint only (no instruct/tool release yet). Leads SciQ (92.4%) & BLiMP (81.2%).',
    isBaseCaveat: true,
  },
] as const;

export interface HonestRivalLoss {
  rival: string;
  size: string;
  strengths: string;
  nedComparison: string;
}

export const HONEST_RIVAL_NOTES: readonly HonestRivalLoss[] = [
  {
    rival: 'IBM Granite-4.0-350M',
    size: '350M (3.4×)',
    strengths: '77.3% BFCL single-turn · 30.6% BFCL v4 · 30–6–1 non-MCP undercard',
    nedComparison: 'Ned is 26.0% BFCL / 11.1% BFCL v4; Granite leads broad enterprise coding & GSM8K (32.5%).',
  },
  {
    rival: 'Liquid LFM2.5-350M',
    size: '354M (3.4×)',
    strengths: '65.7% BFCL · 68.2% IFEval · 25.6% BFCL v4 · 22.0% MATH-500',
    nedComparison: 'Trained on 28T tokens (429× more data); dominates instruction-following prose constraints.',
  },
  {
    rival: 'Google FunctionGemma-270M',
    size: '270M (2.6×)',
    strengths: '49.0% BFCL · 16.9% BFCL v4 · 55.6% AA Safety Index',
    nedComparison: 'Dedicated <start_function_call> grammar excels on single-turn structured API extraction.',
  },
  {
    rival: 'Multiverse LittleLamb',
    size: '300M (2.9×)',
    strengths: '48.0% MATH-500 · 32.0% GSM8K · 93.3% RULER 4K/8K',
    nedComparison: 'Quantum-compressed Qwen3 ancestry dominates competition maths and needle recall.',
  },
  {
    rival: 'AllenAI Olmicro-275M (Raw Base Caveat)',
    size: '275.5M (2.7×)',
    strengths: '92.4% SciQ · 81.2% BLiMP grammar',
    nedComparison: 'Published as a raw base checkpoint only (no SFT/RL). A future Olmicro-Instruct would be a genuine rematch.',
  },
] as const;

export const OFFLINE_LOCAL_TOOL_SPECS = [
  {
    name: 'js.eval',
    title: 'Deterministic JavaScript Evaluator',
    badge: '100% Offline · CSP-Safe',
    description:
      'Runs exact arithmetic, percentages, dates, and JSON transforms inside a pure AST interpreter (safeJsEval.ts) — zero eval(), zero new Function(), zero network access.',
    params: '{ code: string }',
  },
  {
    name: 'browser.time',
    title: 'Device Clock & Timezone',
    badge: '100% Offline',
    description:
      'Returns the current local date, time, and timezone (Australia/Brisbane) directly from the browser clock.',
    params: '{}',
  },
] as const;

/** Safe URL validation for external links rendered in the Space UI. */
export function safeExternalHref(raw?: string): string {
  if (!raw) return '#';
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '#';
  } catch {
    return '#';
  }
}
