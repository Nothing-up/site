// Canonical Eval Directory & Methodology Catalog powering `/leaderboard/evals` and
// `/leaderboard/evals/[slug]`, plus deep links from every benchmark column in FleetLeaderboard
// and HarbourBouts. Pure data, zero DOM or component imports so plain-Node tests & crumbs can read it.

import { CAPABILITY_SUITES } from './evalCatalogCapabilities.ts';
import { MIND_SCIENCE_SUITES } from './evalCatalogMindScience.ts';
import type { EvalMetricDoc, EvalPaperRef, EvalSuiteSpec } from './evalCatalogTypes.ts';

export type { EvalMetricDoc, EvalPaperRef, EvalSuiteSpec };

const ENGINE_BLOB = 'https://github.com/Nothing-up/engine/blob/main';

const QUEENSBERRY_SUITES: readonly EvalSuiteSpec[] = [
  // ============================================================================
  // QUEENSBERRY TITLE · MCP & TOOL CALLING
  // ============================================================================
  {
    slug: 'when2call',
    title: 'When2Call · Knowing When (Not) to Use a Tool',
    shortTitle: 'When2Call',
    category: 'mcp',
    roundTag: 'Title · R1',
    group: 'queensberry',
    badge: 'Industry Standard',
    paper: {
      title: 'When2Call: When (not) to Call Tools',
      authors: 'NVIDIA NeMo / Tool-Use Research',
      year: 2025,
      url: 'https://arxiv.org/abs/2504.18258',
      venue: 'arXiv:2504.18258',
    },
    plainSummary:
      'Gives an AI a toolbox of apps and checks whether it makes the right call: use the right tool, ask for missing info, admit none of its tools fit, or just answer directly without touching a tool.',
    whyItMatters:
      'Give a small AI a hammer and everything starts looking like a nail — many compact models fire bogus tool calls whenever tools are listed. Real assistants need restraint just as much as action.',
    protocolSteps: [
      'Show the model a user request alongside a list of available tools (with descriptions and required inputs).',
      'Offer four realistic responses: calling the right tool, asking the user for missing details, saying it cannot do the job with these tools, or answering directly.',
      'Score whether the model chooses the exact right action across up to 3,652 scenarios, reporting both accuracy and its statistical margin of error.',
    ],
    sub1bAdaptations: [
      'Evaluated through a single fair harness across plain base models, chat models, and tool-tuned models with zero retries or cherry-picking.',
      'Prints the exact number of questions tested (`n`) next to every score so smaller pilot samples are never mistaken for full 3,652-question runs.',
    ],
    limitations: [
      'Tests single-turn tool judgement — it does not measure whether an AI keeps track of things across a 5-step back-and-forth workflow (see BFCL v4 for that).',
      'Pilot runs on fewer questions carry a wider uncertainty margin; use the "Full test only" filter in the table below for strict apples-to-apples comparisons.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/when2call.py',
    metrics: [
      {
        key: 'when2call',
        label: 'When2Call Accuracy',
        direction: 'higher',
        unit: '%',
        scopeLabel: '3,652 tool scenarios · 4 action choices',
        baselineHint: 'Random guessing: 25%',
        whatItMeasures: 'Share of requests where the AI picks the right move: call the right tool, ask for missing details, refuse an impossible tool request, or answer directly.',
        plainExplainer:
          'Imagine asking an AI assistant "Book me a flight to Melbourne" without telling it what date you want to travel. A reckless AI guesses a random date and hits "book"; a smart AI pauses and asks "Which date?" When2Call tests 3,652 scenarios like this to measure judgement and restraint.',
        howItWorks:
          'Each scenario gives 4 candidate actions (direct answer, tool call, ask for missing info, or cannot answer). We check which option the model rates best, with random guessing sitting at 25%.',
        caveats:
          'Single-turn decision only — check BFCL v4 and LiveMCPBench to see how models handle multi-step tool chains and big real-world tool menus.',
        sourceFile: 'src/nothingup/eval/benchmarks/when2call.py',
      },
    ],
  },
  {
    slug: 'bfcl',
    title: 'BFCL Single-Turn · Calling Functions Accurately',
    shortTitle: 'BFCL ST',
    category: 'mcp',
    roundTag: 'Title · R2',
    group: 'queensberry',
    badge: 'Industry Standard',
    paper: {
      title: 'Berkeley Function Calling Leaderboard (BFCL)',
      authors: 'Shishir G. Patil et al., UC Berkeley Gorilla',
      year: 2024,
      url: 'https://gorilla.cs.berkeley.edu/leaderboard.html',
      venue: 'UC Berkeley',
    },
    plainSummary:
      'Tests whether an AI can fill out a single function call cleanly — picking the exact right tool name, filling in every required field with the right type of value, or staying silent when no tool fits.',
    whyItMatters:
      'One-shot function calling is the foundation of every AI agent. If a model misspells a tool name or puts text where a number belongs, the app crashes before the task even starts.',
    protocolSteps: [
      'Hand the model one or more tool definitions (names, descriptions, parameter types) alongside a natural-language user request.',
      'Check the model’s generated call automatically for exact function name, required arguments, valid data types, and correct values — or proper refusal on irrelevant prompts.',
      'Note a helpful anchor: a lazy model that *never* calls any tool automatically scores 16.7% just from the "no tool needed" slice.',
    ],
    sub1bAdaptations: [
      'Graded by Nothing Up’s open-source checker across all models on identical terms — comparable within our leaderboard, not directly against UC Berkeley’s closed submission table.',
    ],
    limitations: [
      'Some older runs used a smaller question count than recent runs (check the Tested column and use "Full test only" if comparing closely).',
      'Strict argument matching can occasionally mark a reasonable wording variation in free-text parameters as wrong.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/bfcl.py',
    metrics: [
      {
        key: 'bfcl',
        label: 'BFCL Single-Turn Accuracy',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Single, multi-tool, parallel & irrelevance calls',
        baselineHint: 'Never calling a tool gets 16.7%',
        whatItMeasures: 'Exact tool name, argument names, types, and values on one-shot function-calling requests (plus declining irrelevant tools).',
        plainExplainer:
          'UC Berkeley’s BFCL is the industry’s best-known driving test for tool use. It hands the AI real API descriptions (weather, math, search, booking) and asks it to produce an exact machine-readable call — or decline when none of the offered tools match the user’s question.',
        howItWorks:
          'Our open checker parses the model’s call structure automatically (no human judge) and checks every required key and value type. Always doing nothing gets 16.7% from the irrelevance slice.',
        caveats:
          'This is "our version" run on our own open checker so every model competes identically — don’t compare raw numbers directly against Gorilla’s official web leaderboard.',
        sourceFile: 'src/nothingup/eval/benchmarks/bfcl.py',
      },
    ],
  },
  {
    slug: 'bfcl-v4',
    title: 'BFCL v4 · Multi-Step Tool Workflows & Memory',
    shortTitle: 'BFCL v4',
    category: 'mcp',
    roundTag: 'Title · R3',
    group: 'queensberry',
    badge: 'Industry Standard',
    paper: {
      title: 'Berkeley Function Calling Leaderboard v4 (Agentic)',
      authors: 'UC Berkeley Gorilla Team',
      year: 2025,
      url: 'https://gorilla.cs.berkeley.edu/leaderboard.html',
      venue: 'UC Berkeley',
    },
    plainSummary:
      'Puts the AI inside a multi-step workspace — managing files, tickets, travel bookings, web search, and memory across several back-and-forth turns instead of just one isolated command.',
    whyItMatters:
      'Many tiny models look decent on a single tool call, then completely lose the plot by step 3 once tool outputs start changing files or returning errors. BFCL v4 exposes whether a model can finish a real multi-step errand.',
    protocolSteps: [
      'Run interactive multi-turn episodes against simulated apps (file systems, travel, trading, messaging, ticket trackers, web search, and memory).',
      'Feed each simulated app’s real response back to the model turn by turn until it finishes the job.',
      'Check whether the final workspace state and steps taken match the exact intended outcome.',
    ],
    sub1bAdaptations: [
      'Run on a fixed, balanced sample across all sub-1B contenders at matching context length and deterministic decoding so comparisons stay fair.',
    ],
    limitations: [
      'Because this uses our open sample harness rather than an official Gorilla submission, compare models strictly within this board.',
      'Multi-step stateful tasks are very hard for models under 1 billion parameters — even 10%–25% is far ahead of models that collapse to 0%.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/bfcl_v4.py',
    metrics: [
      {
        key: 'bfcl-v4',
        label: 'BFCL v4 Overall',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Multi-turn apps, web search & agent memory',
        baselineHint: 'Hard multi-step test (0% guessing)',
        whatItMeasures: 'Share of multi-turn agent workflows completed accurately from start to finish.',
        plainExplainer:
          'Unlike single-turn tool tests, BFCL v4 puts the AI at a live desk: "Check what files are in this folder, move the invoice, then send a confirmation message." Each action changes the simulated environment, so the model has to react to real tool feedback.',
        howItWorks:
          'Executes authentic simulated app APIs step by step and verifies both the final environment state and trajectory constraints automatically.',
        caveats:
          'Our open sample run is built for fair side-by-side comparisons on this board, not direct parity with published frontier scores.',
        sourceFile: 'src/nothingup/eval/benchmarks/bfcl_v4.py',
      },
    ],
  },
  {
    slug: 'livemcpbench',
    title: 'LiveMCPBench · Real MCP App Routing',
    shortTitle: 'LiveMCPBench',
    category: 'mcp',
    roundTag: 'Title · R4',
    group: 'queensberry',
    badge: 'Industry Standard',
    paper: {
      title: 'LiveMCPBench: Benchmarking LLM Agents in Live Model Context Protocol Environments',
      authors: 'ICIP Lab',
      year: 2025,
      url: 'https://huggingface.co/datasets/ICIP/LiveMCPBench',
      venue: 'HuggingFace / ICIP',
    },
    plainSummary:
      'Tests how reliably an AI picks the right tool and fills in valid inputs when handed real Model Context Protocol (MCP) server menus — the open plug-in standard used by modern AI apps.',
    whyItMatters:
      'MCP is rapidly becoming the "USB-C port" connecting AI assistants to real software (calendars, docs, databases, browsers). Choosing cleanly from messy real-world MCP tool menus is the core job of a local on-device assistant.',
    protocolSteps: [
      'Load 95 real-world tasks paired with realistic multi-tool MCP menus drawn from 70 real MCP servers.',
      'Ask the model to pick the right tool and emit a valid JSON payload with all required fields.',
      'Verify exact tool choice, required fields, and clean JSON structure offline so flaky live websites never skew scores.',
    ],
    sub1bAdaptations: [
      'Scored deterministically offline against the pinned `ICIP/LiveMCPBench` dataset (`n=95`) so every model sees identical tool descriptions with zero network drift.',
    ],
    limitations: [
      'Verifies accurate tool routing and valid structured payloads against the recorded task spec rather than executing live side effects on external websites.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/livemcpbench.py',
    metrics: [
      {
        key: 'livemcpbench',
        label: 'LiveMCPBench Accuracy',
        direction: 'higher',
        unit: '%',
        scopeLabel: '95 tasks · 70 real MCP server tool specs',
        baselineHint: 'Must pick right tool + valid JSON fields',
        whatItMeasures: 'Share of real MCP requests routed to the right tool with valid structured arguments.',
        plainExplainer:
          'Hands the AI realistic menus of Model Context Protocol tools (the same plug-in format used by desktop AI apps and coding editors) and checks whether it chooses the exact right tool and fills out valid JSON inputs.',
        howItWorks:
          'Checks exact tool name, required parameters, and JSON validity across all 95 pinned LiveMCPBench tasks.',
        caveats:
          'Measures clean tool selection and argument formatting offline without external network calls.',
        sourceFile: 'src/nothingup/eval/benchmarks/livemcpbench.py',
      },
    ],
  },
  {
    slug: 'jsonschemabench',
    title: 'JSONSchemaBench · Strict Structured Data Output',
    shortTitle: 'JSONSchemaBench',
    category: 'mcp',
    roundTag: 'Title · R5',
    group: 'queensberry',
    badge: 'Industry Standard',
    paper: {
      title: 'Generating Structured Outputs from Language Models: Benchmark and Studies',
      authors: 'EPFL DLAB',
      year: 2025,
      url: 'https://huggingface.co/datasets/epfl-dlab/JSONSchemaBench',
      venue: 'EPFL DLAB',
    },
    plainSummary:
      'Tests whether an AI can output spotless, strictly valid JSON data matching real-world software blueprints — nested objects, allowed choices, required keys, and number limits — completely on its own without training wheels.',
    whyItMatters:
      'Software apps break if an AI forgets one closing bracket, invents an extra field, or writes `"five"` instead of `5`. Measuring this *without* external grammar crutches reveals whether the model truly understands structured data.',
    protocolSteps: [
      'Prompt each model with 60 real-world JSON Schema blueprints collected from real GitHub projects.',
      'Let the model generate freely — zero constrained-decoding masks or post-hoc regex repairs.',
      'Validate the raw output strictly against the JSON Schema Draft-07 specification: pass or fail.',
    ],
    sub1bAdaptations: [
      'Run strictly unconstrained so you see the model’s native structural discipline rather than a sampler forcing valid syntax.',
    ],
    limitations: [
      'Checks whether the output matches the exact data blueprint (structure, types, limits), not whether made-up text inside a string field is factually true.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/jsonschemabench.py',
    metrics: [
      {
        key: 'jsonschemabench',
        label: 'JSONSchemaBench Compliance',
        direction: 'higher',
        unit: '%',
        scopeLabel: '60 real GitHub JSON Schemas · unconstrained',
        baselineHint: 'Strict pass/fail (zero syntax repair)',
        whatItMeasures: 'Share of raw, unconstrained AI outputs that pass strict JSON Schema Draft-07 validation without any fixes.',
        plainExplainer:
          'Imagine asking an assistant to fill in a strict computer form where dates must follow `YYYY-MM-DD`, numbers must stay between 1 and 10, and no extra fields are allowed. JSONSchemaBench checks how often the AI nails every rule on its own.',
        howItWorks:
          'Every output is checked by a strict JSON Schema Draft-07 validator with zero cleanup or constrained-sampling crutches.',
        caveats:
          'Tests formatting and schema precision only — a valid JSON object can still contain placeholder text.',
        sourceFile: 'src/nothingup/eval/benchmarks/jsonschemabench.py',
      },
    ],
  },
  {
    slug: 'mcp-house-gates',
    title: 'Top-100 MCP & Flagship 100M Release Gate',
    shortTitle: 'House MCP Gates',
    category: 'mcp',
    roundTag: 'Title · Gate',
    group: 'queensberry',
    badge: 'Nothing Up Suite',
    paper: {
      title: 'Nothing Up Queensberry MCP Charter & Release Gate',
      authors: 'Nothing Up Research',
      year: 2026,
      url: 'https://github.com/Nothing-up/engine',
      venue: 'Nothing Up Open Engine',
    },
    plainSummary:
      'Nothing Up’s own tough stress tests across 100 real-world MCP tool families and the final graduation checklist a model must pass before shipping.',
    whyItMatters:
      'External benchmarks can miss practical everyday edge cases. These house gates test multi-server handoffs, noisy 5,000-character tool replies, strict extra-key rejection, and knowing when to abstain across 100 diverse tools.',
    protocolSteps: [
      'Test 100 held-out scenarios (1 per server across 100 MCP servers) spanning strict schemas, 2-step lookups, 3–5 step loops, multi-server menus, long noisy responses, and abstention.',
      'Combine core tool accuracy, multi-turn reliability, restraint, and schema lookup into the Flagship graduation gate.',
    ],
    sub1bAdaptations: [
      'Built specifically for tiny on-device local tool callers with zero overlap between training templates and held-out test scenarios.',
    ],
    limitations: [
      'Because Nothing Up wrote these tests ourselves, always read them alongside the 5 independent Queensberry industry standards.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/top100_mcp_eval.py',
    metrics: [
      {
        key: 'top100-mcp',
        label: 'Top-100 MCP Stress Test',
        direction: 'higher',
        unit: '%',
        scopeLabel: '100 held-out scenarios · 5 slices × 20 items',
        baselineHint: 'Graduation bar: 75%',
        whatItMeasures: 'End-to-end tool accuracy across 100 different MCP tool servers — schemas, multi-step loops, parallel calls, noisy logs, and abstention.',
        plainExplainer:
          'A broad practical obstacle course covering 100 distinct MCP tools in five 20-item slices: strict schemas, 2-step fetch chains, 3–5 step loops, crowded 8–16 tool menus, and digging facts out of huge noisy tool responses (or refusing irrelevant prompts).',
        howItWorks:
          'Every item uses strictly held-out names, IDs, and fixtures and is verified automatically against strict argument and abstention rules.',
        caveats:
          'In-house suite — great for catching real-world regressions, always paired with external standards.',
        sourceFile: 'src/nothingup/eval/benchmarks/top100_mcp_eval.py',
      },
      {
        key: 'flagship-100m-gate',
        label: 'Flagship 100M Graduation Gate',
        direction: 'higher',
        unit: '%',
        scopeLabel: 'Combined pre-release quality gate',
        baselineHint: 'Composite readiness score for local release',
        whatItMeasures: 'Overall graduation pass rate combining tool calling, restraint, schema lookup, and JS-assisted problem solving.',
        plainExplainer:
          'Before a Nothing Up 100M model graduates for public release, it has to clear a balanced multi-skill checklist rather than gaming just one benchmark. This composite tracks how much of that full gate a model passes.',
        howItWorks:
          'Aggregates strict pass rates across the flagship release-gate checks with zero retries.',
        caveats:
          'Designed as Nothing Up’s own release checklist rather than a universal third-party leaderboard.',
        sourceFile: 'src/nothingup/eval/benchmarks/flagship_100m_gate.py',
      },
    ],
  },
];

export const EVAL_SUITES: readonly EvalSuiteSpec[] = [
  ...QUEENSBERRY_SUITES,
  ...CAPABILITY_SUITES,
  ...MIND_SCIENCE_SUITES,
] as const;

const SUITE_BY_SLUG = new Map<string, EvalSuiteSpec>();
const SUITE_BY_BENCH_KEY = new Map<string, EvalSuiteSpec>();
const METRIC_BY_BENCH_KEY = new Map<string, EvalMetricDoc>();

for (const suite of EVAL_SUITES) {
  SUITE_BY_SLUG.set(suite.slug, suite);
  for (const m of suite.metrics) {
    SUITE_BY_BENCH_KEY.set(m.key, suite);
    METRIC_BY_BENCH_KEY.set(m.key, m);
  }
}

export function evalSuiteBySlug(slug: string): EvalSuiteSpec | undefined {
  return SUITE_BY_SLUG.get(slug);
}

export function evalSuiteForBenchmark(benchKey: string): EvalSuiteSpec | undefined {
  return SUITE_BY_BENCH_KEY.get(benchKey);
}

export function evalMetricByKey(benchKey: string): EvalMetricDoc | undefined {
  return METRIC_BY_BENCH_KEY.get(benchKey);
}

export function evalHrefForBenchmark(benchKey: string): string {
  const suite = SUITE_BY_BENCH_KEY.get(benchKey);
  if (!suite) return '/leaderboard/evals';
  return `/leaderboard/evals/${encodeURIComponent(suite.slug)}#${encodeURIComponent(benchKey)}`;
}

const CHECKPOINT_KEY_ALIASES: Record<string, string> = {
  gsm8k: 'lm-eval-gsm8k',
  mmlu: 'lm-eval-mmlu',
  hellaswag: 'lm-eval-hellaswag',
  boolq: 'lm-eval-boolq',
  arc_easy: 'arc-ai2-easy',
  arc_challenge: 'arc-ai2-challenge',
};

/** Resolve either a canonical leaderboard key or an underscore/checkpoint alias (e.g. `bfcl_v4`, `gsm8k`) to its eval guide URL, or null if not a catalogued benchmark. */
export function evalHrefForAnyKey(rawKey: string): string | null {
  if (SUITE_BY_BENCH_KEY.has(rawKey)) return evalHrefForBenchmark(rawKey);
  const aliased = CHECKPOINT_KEY_ALIASES[rawKey];
  if (aliased && SUITE_BY_BENCH_KEY.has(aliased)) return evalHrefForBenchmark(aliased);
  const hyphenated = rawKey.replace(/_/g, '-');
  if (SUITE_BY_BENCH_KEY.has(hyphenated)) return evalHrefForBenchmark(hyphenated);
  return null;
}

export function evalSourceUrl(relPath: string): string {
  return `${ENGINE_BLOB}/${relPath.replace(/^\/+/, '')}`;
}
