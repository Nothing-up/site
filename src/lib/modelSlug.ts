// Canonical URL slugs and lightweight catalog for scored leaderboard models (/leaderboard/models/<slug>).
// Pure module (no `@/` path aliases or React imports) so Astro static routes, breadcrumbs (`src/lib/crumbs.ts`),
// Node public tests, and client islands can all share the exact same URL mapping.

export interface ScoredModelCatalogEntry {
  slug: string;
  modelKey: string;
  name: string;
  org: string;
  paramsM: number;
}

export const SCORED_MODEL_CATALOG: readonly ScoredModelCatalogEntry[] = [
  { slug: 'pythia-14m', modelKey: 'outside:EleutherAI/pythia-14m', name: 'Pythia-14M', org: 'EleutherAI', paramsM: 14 },
  { slug: 'pythia-31m', modelKey: 'outside:EleutherAI/pythia-31m', name: 'Pythia-31M', org: 'EleutherAI', paramsM: 31 },
  { slug: 'pythia-70m', modelKey: 'outside:EleutherAI/pythia-70m', name: 'Pythia-70M', org: 'EleutherAI', paramsM: 70 },
  { slug: 'falcon-h1-tiny-90m', modelKey: 'outside:tiiuae/Falcon-H1-Tiny-90M', name: 'Falcon-H1-Tiny-90M', org: 'TII', paramsM: 90 },
  { slug: 'ned-kelly-100m', modelKey: 'nothing-up/ned-kelly-100m', name: 'Ned Kelly 100M', org: 'Nothing Up', paramsM: 103.1 },
  { slug: 'gpt2', modelKey: 'outside:openai-community/gpt2', name: 'GPT-2 (124M)', org: 'OpenAI', paramsM: 124 },
  { slug: 'mamba-130m-hf', modelKey: 'outside:state-spaces/mamba-130m-hf', name: 'Mamba-130M', org: 'State Spaces', paramsM: 130 },
  { slug: 'smollm2-135m', modelKey: 'outside:HuggingFaceTB/SmolLM2-135M', name: 'SmolLM2-135M', org: 'HuggingFaceTB', paramsM: 135 },
  { slug: 'mobilellm-r1-140m', modelKey: 'outside:facebook/MobileLLM-R1-140M', name: 'MobileLLM-R1-140M', org: 'Meta', paramsM: 140 },
  { slug: 'pythia-160m', modelKey: 'outside:EleutherAI/pythia-160m', name: 'Pythia-160M', org: 'EleutherAI', paramsM: 160 },
  { slug: 'gemma-3-270m', modelKey: 'outside:google/gemma-3-270m', name: 'Gemma-3-270M', org: 'Google', paramsM: 270 },
  { slug: 'olmicro-275m', modelKey: 'outside:allenai/olmicro-275M', name: 'olmicro-275M', org: 'AllenAI', paramsM: 275.5 },
  { slug: 'littlelamb', modelKey: 'outside:MultiverseComputingCAI/LittleLamb', name: 'LittleLamb', org: 'Multiverse Computing', paramsM: 300 },
  { slug: 'mnn-pocket-0-3b', modelKey: 'outside:taobao-mnn/MNN-Pocket-0.3B', name: 'MNN-Pocket-0.3B', org: 'Alibaba', paramsM: 300 },
  { slug: 'granite-4-0-350m', modelKey: 'outside:ibm-granite/granite-4.0-350m', name: 'Granite-4.0-350M', org: 'IBM', paramsM: 350 },
  { slug: 'granite-4-0-h-350m', modelKey: 'outside:ibm-granite/granite-4.0-h-350m', name: 'Granite-4.0-H-350M', org: 'IBM', paramsM: 350 },
  { slug: 'lfm2-5-350m', modelKey: 'outside:LiquidAI/LFM2.5-350M', name: 'LFM2.5-350M', org: 'Liquid AI', paramsM: 350 },
  { slug: 'pleias-350m-preview', modelKey: 'outside:PleIAs/Pleias-350m-Preview', name: 'Pleias-350m-Preview', org: 'PleIAs', paramsM: 350 },
  { slug: 'mobilellm-r1-360m', modelKey: 'outside:facebook/MobileLLM-R1-360M', name: 'MobileLLM-R1-360M', org: 'Meta', paramsM: 360 },
  { slug: 'smollm2-360m', modelKey: 'outside:HuggingFaceTB/SmolLM2-360M', name: 'SmolLM2-360M', org: 'HuggingFaceTB', paramsM: 360 },
  { slug: 'mamba-370m-hf', modelKey: 'outside:state-spaces/mamba-370m-hf', name: 'Mamba-370M', org: 'State Spaces', paramsM: 370 },
  { slug: 'pythia-410m', modelKey: 'outside:EleutherAI/pythia-410m', name: 'Pythia-410M', org: 'EleutherAI', paramsM: 410 },
  { slug: 'olmicro-450m', modelKey: 'outside:allenai/olmicro-450M', name: 'olmicro-450M', org: 'AllenAI', paramsM: 454.2 },
  { slug: 'falcon-h1-0-5b', modelKey: 'outside:tiiuae/Falcon-H1-0.5B', name: 'Falcon-H1-0.5B', org: 'TII', paramsM: 500 },
  { slug: 'hunyuan-0-5b', modelKey: 'outside:tencent/Hunyuan-0.5B', name: 'Hunyuan-0.5B', org: 'Tencent', paramsM: 500 },
  { slug: 'minicpm4-0-5b', modelKey: 'outside:openbmb/MiniCPM4-0.5B', name: 'MiniCPM4-0.5B', org: 'OpenBMB', paramsM: 500 },
  { slug: 'qwen2-5-0-5b', modelKey: 'outside:Qwen/Qwen2.5-0.5B', name: 'Qwen2.5-0.5B', org: 'Qwen', paramsM: 500 },
  { slug: 'falcon-h1-tiny-0-6b', modelKey: 'outside:tiiuae/Falcon-H1-Tiny-0.6B', name: 'Falcon-H1-Tiny-0.6B', org: 'TII', paramsM: 600 },
  { slug: 'qwen3-0-6b', modelKey: 'outside:Qwen/Qwen3-0.6B', name: 'Qwen3-0.6B', org: 'Qwen', paramsM: 600 },
  { slug: 'lfm2-700m', modelKey: 'outside:LiquidAI/LFM2-700M', name: 'LFM2-700M', org: 'Liquid AI', paramsM: 700 },
  { slug: 'qwen3-5-0-8b', modelKey: 'outside:Qwen/Qwen3.5-0.8B', name: 'Qwen3.5-0.8B', org: 'Qwen', paramsM: 800 },
  { slug: 'olmicro-810m', modelKey: 'outside:allenai/olmicro-810M', name: 'olmicro-810M', org: 'AllenAI', paramsM: 810.4 },
  { slug: 'mobilellm-r1-950m', modelKey: 'outside:facebook/MobileLLM-R1-950M', name: 'MobileLLM-R1-950M', org: 'Meta', paramsM: 950 },
  { slug: 'falcon3-1b', modelKey: 'outside:tiiuae/Falcon3-1B', name: 'Falcon3-1B', org: 'TII', paramsM: 1000 },
  { slug: 'gemma-3-1b', modelKey: 'outside:google/gemma-3-1b', name: 'Gemma-3-1B', org: 'Google', paramsM: 1000 },
  { slug: 'granite-4-0-1b', modelKey: 'outside:ibm-granite/granite-4.0-1b', name: 'Granite-4.0-1B', org: 'IBM', paramsM: 1000 },
  { slug: 'llama-3-2-1b', modelKey: 'outside:meta-llama/Llama-3.2-1B', name: 'Llama-3.2-1B', org: 'Meta', paramsM: 1000 },
  { slug: 'maincoder-1b', modelKey: 'outside:Maincode/Maincoder-1B', name: 'Maincoder-1B', org: 'Maincode', paramsM: 1000 },
  { slug: 'minicpm5-1b', modelKey: 'outside:openbmb/MiniCPM5-1B', name: 'MiniCPM5-1B', org: 'OpenBMB', paramsM: 1000 },
  { slug: 'pythia-1b', modelKey: 'outside:EleutherAI/pythia-1b', name: 'Pythia-1B', org: 'EleutherAI', paramsM: 1000 },
  { slug: 'olmo-1b', modelKey: 'outside:allenai/OLMo-1B', name: 'OLMo-1B', org: 'AllenAI', paramsM: 1176.8 },
  { slug: 'olmicro-1-4b', modelKey: 'outside:allenai/olmicro-1.4B', name: 'olmicro-1.4B', org: 'AllenAI', paramsM: 1422.1 },
  { slug: 'bolmo-1b', modelKey: 'outside:allenai/Bolmo-1B', name: 'Bolmo-1B', org: 'AllenAI', paramsM: 1468.9 },
  { slug: 'olmo-2-0425-1b', modelKey: 'outside:allenai/OLMo-2-0425-1B', name: 'OLMo-2-0425-1B', org: 'AllenAI', paramsM: 1484.9 },
  { slug: 'qwen3-1-7b', modelKey: 'outside:Qwen/Qwen3-1.7B', name: 'Qwen3-1.7B', org: 'Qwen', paramsM: 1700 },
  { slug: 'gemma-2-2b', modelKey: 'outside:google/gemma-2-2b', name: 'Gemma-2-2B', org: 'Google', paramsM: 2000 },
  { slug: 'olmicro-2-7b', modelKey: 'outside:allenai/olmicro-2.7B', name: 'olmicro-2.7B', org: 'AllenAI', paramsM: 2688.6 },
  { slug: 'phi-2', modelKey: 'outside:microsoft/phi-2', name: 'Phi-2', org: 'Microsoft', paramsM: 2700 },
  { slug: 'smollm3-3b', modelKey: 'outside:HuggingFaceTB/SmolLM3-3B', name: 'SmolLM3-3B', org: 'HuggingFaceTB', paramsM: 3000 },
  { slug: 'llama-3-2-3b', modelKey: 'outside:meta-llama/Llama-3.2-3B', name: 'Llama-3.2-3B', org: 'Meta', paramsM: 3200 },
  { slug: 'phi-4-mini', modelKey: 'outside:microsoft/Phi-4-mini', name: 'Phi-4-Mini', org: 'Microsoft', paramsM: 3800 },
  { slug: 'gemma-3-4b', modelKey: 'outside:google/gemma-3-4b', name: 'Gemma-3-4B', org: 'Google', paramsM: 4000 },
  { slug: 'qwen3-4b', modelKey: 'outside:Qwen/Qwen3-4B', name: 'Qwen3-4B', org: 'Qwen', paramsM: 4000 },
  { slug: 'qwen3-8-27b', modelKey: 'outside:Qwen/Qwen3.8-27B', name: 'Qwen3.8-27B', org: 'Qwen', paramsM: 27000 },
] as const;

const BY_SLUG = new Map<string, ScoredModelCatalogEntry>(
  SCORED_MODEL_CATALOG.map((e) => [e.slug, e]),
);

const BY_KEY_LOWER = new Map<string, ScoredModelCatalogEntry>(
  SCORED_MODEL_CATALOG.map((e) => [e.modelKey.toLowerCase(), e]),
);

/** Derive a clean, stable, URL-safe kebab-case slug from any fleet `model_key` (works for future models too). */
export function modelSlugFor(modelKey: string): string {
  const known = BY_KEY_LOWER.get(modelKey.toLowerCase());
  if (known) return known.slug;
  const stripped = modelKey.replace(/^outside:/i, '');
  const slash = stripped.indexOf('/');
  const tail = slash >= 0 ? stripped.slice(slash + 1) : stripped;
  return tail
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Canonical public route for a scored leaderboard model's dedicated portrait & scorecard page. */
export function modelHrefFor(modelKey: string): string {
  return `/leaderboard/models/${encodeURIComponent(modelSlugFor(modelKey))}`;
}

export function modelCatalogBySlug(slug: string): ScoredModelCatalogEntry | undefined {
  return BY_SLUG.get(slug.trim().toLowerCase());
}

export function modelCatalogByKey(modelKey: string): ScoredModelCatalogEntry | undefined {
  return BY_KEY_LOWER.get(modelKey.trim().toLowerCase());
}

/** Default leaderboard return URL matching a model's parameter band. */
export function defaultLeaderboardHrefFor(paramsM: number | null | undefined): string {
  if (paramsM != null && Number.isFinite(paramsM) && paramsM > 1000) {
    return '/models/ostrom?tab=leaderboard#all';
  }
  return '/models/ostrom?tab=leaderboard#sub-1b';
}

const ORIGIN_KEY = 'nu.leaderboard.origin';

/** Remember the exact leaderboard URL (including `?tab=` and `#all` / `#sub-400m` hash) before opening a model page. */
export function rememberLeaderboardOrigin(): void {
  if (typeof window === 'undefined') return;
  try {
    const cur = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (cur.startsWith('/')) window.sessionStorage.setItem(ORIGIN_KEY, cur);
  } catch {
    // Private browsing or storage disabled — safe to ignore.
  }
}

export interface LeaderboardOrigin {
  href: string;
  label: string;
}

/** Return the remembered leaderboard URL if one was saved, otherwise the sensible default for this model's size. */
export function readLeaderboardOrigin(paramsM: number | null | undefined): LeaderboardOrigin {
  const fallback: LeaderboardOrigin = {
    href: defaultLeaderboardHrefFor(paramsM),
    label: paramsM != null && paramsM > 1000 ? 'Back to All-Models Leaderboard' : 'Back to Sub-1B Leaderboard',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.sessionStorage.getItem(ORIGIN_KEY);
    if (!saved || !saved.startsWith('/') || saved.startsWith('/leaderboard/models/')) return fallback;
    if (saved.startsWith('/models/ned-kelly/leaderboard')) {
      return { href: saved, label: 'Back to Ned Kelly Leaderboard' };
    }
    if (saved.startsWith('/models/ostrom')) {
      return {
        href: saved,
        label: saved.includes('#all') ? 'Back to All-Models Leaderboard' : 'Back to Ostrom Leaderboard',
      };
    }
    if (saved.startsWith('/leaderboard/evals/')) {
      return { href: saved, label: 'Back to Eval Standings' };
    }
    if (saved === '/leaderboard/models' || saved === '/leaderboard/models/') {
      return { href: '/leaderboard/models', label: 'Back to Scored Models' };
    }
    return { href: saved, label: 'Back to Leaderboard' };
  } catch {
    return fallback;
  }
}
