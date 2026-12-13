// The outside models with a page of their own under /leaderboard/competitor/<model> (10 November; a shared list since
// 2 December, the UI audit's second round). The page routes and the index both read it, and each page passes its own
// id to the island in the case written here: Netlify serves the address lowercased, and the API's lookup is exact.
export const COMPETITORS: readonly string[] = [
  'EleutherAI/pythia-14m',
  'EleutherAI/pythia-31m',
  'EleutherAI/pythia-70m',
  'EleutherAI/pythia-160m',
  'EleutherAI/pythia-410m',
  'Qwen/Qwen3-0.6B',
  'microsoft/phi-2',
  'mlx-community/gemma-2-2b',
  'mlx-community/Qwen3-1.7B-4bit',
  'mlx-community/Llama-3.2-3B-bf16',
  'mlx-community/SmolLM3-3B-Base-4bit',
  'mlx-community/Phi-4-mini-instruct-4bit',
  'mlx-community/Qwen3-4B-4bit',
  'mlx-community/gemma-3-text-4b-pt-4bit',
  // a pulled model with no reading yet: its page says so instead of 404ing (12 November)
  'inclusionAI/Ling-3.0-tiny',
];

/** A competitor's page address: the id contains a slash, so it is one encoded segment. */
export const competitorHref = (id: string): string => `/leaderboard/competitor/${encodeURIComponent(id)}`;
