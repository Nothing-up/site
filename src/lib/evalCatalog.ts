// Canonical Eval Directory & Methodology Catalog powering `/leaderboard/evals` and
// `/leaderboard/evals/[slug]`, plus deep links from every benchmark column in FleetLeaderboard
// and HarbourBouts. Pure data, zero DOM or component imports so plain-Node tests & crumbs can read it.

import type { LeaderboardCategoryKey } from './leaderboardCategories';

const ENGINE_BLOB = 'https://github.com/Nothing-up/engine/blob/main';

export interface EvalMetricDoc {
  key: string;
  label: string;
  direction: 'higher' | 'lower';
  unit: string;
  whatItMeasures: string;
  formula?: string;
}

export interface EvalPaperRef {
  title: string;
  authors: string;
  year: number;
  url?: string;
  venue?: string;
}

export interface EvalSuiteSpec {
  slug: string;
  title: string;
  shortTitle: string;
  category: LeaderboardCategoryKey;
  roundTag: string;
  group: 'queensberry' | 'capabilities' | 'mind_science';
  badge: 'Industry Standard' | 'Nothing Up Suite' | 'Mind Science Protocol';
  paper: EvalPaperRef;
  plainSummary: string;
  whyItMatters: string;
  protocolSteps: readonly string[];
  sub1bAdaptations: readonly string[];
  limitations: readonly string[];
  sourceFile: string;
  runnerScript?: string;
  metrics: readonly EvalMetricDoc[];
}

export const EVAL_SUITES: readonly EvalSuiteSpec[] = [
  // ============================================================================
  // QUEENSBERRY TITLE · MCP & TOOL CALLING
  // ============================================================================
  {
    slug: 'when2call',
    title: 'When2Call · Tool Restraint & Selection',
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
      'Measures whether a model knows not only which tool to invoke, but when to abstain, ask for missing arguments, or answer directly instead of firing a bogus tool call.',
    whyItMatters:
      'Small models often over-trigger tools whenever schemas appear in the prompt. Real edge agents must refuse missing-parameter or out-of-scope calls just as reliably as they execute valid ones.',
    protocolSteps: [
      'Present a user request alongside available JSON tool schemas covering direct-call, abstain/clarify, and direct-answer cases.',
      'Score exact three-way action routing (call correct tool + arguments vs ask/refuse vs direct response) under deterministic decoding.',
      'Report overall accuracy with binomial standard error and exact evaluated sample count n.',
    ],
    sub1bAdaptations: [
      'Evaluated through Nothing Up’s unified adapter across base, chat-templated, and native `<tool>` token dialects with zero retries.',
    ],
    limitations: [
      'Single-turn tool routing does not capture multi-step state drift across 5+ chained MCP responses.',
      'Subset runs carry higher sampling variance than the full test split; check the exact `n` printed under every score.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/when2call.py',
    metrics: [
      {
        key: 'when2call',
        label: 'When2Call Accuracy',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Share of prompts where the model picks the right decision (valid tool call, clarify/abstain, or direct answer).',
      },
    ],
  },
  {
    slug: 'bfcl',
    title: 'BFCL Single-Turn (Our Version)',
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
      'Tests whether a model emits a syntactically and semantically exact single function call (name, parameter keys, types, and values) or correctly declines an irrelevance prompt.',
    whyItMatters:
      'Single-turn AST accuracy is the bedrock floor of tool use: if a model cannot bind arguments cleanly once, multi-turn workflows collapse immediately.',
    protocolSteps: [
      'Provide function signatures and natural-language requests spanning simple, multiple, parallel, and irrelevance buckets.',
      'Parse model output via AST/JSON validation against ground-truth function names and parameter constraints.',
      'Note: a model that never emits a tool call scores 16.7% from the irrelevance slice alone.',
    ],
    sub1bAdaptations: [
      'Scored by Nothing Up’s open checker rather than the closed Gorilla submission harness; scores are comparable inside our board, not against official BFCL tables.',
    ],
    limitations: [
      'Older runs used a smaller question count than post-December runs (flagged directly on the leaderboard when mixed).',
      'String formatting strictness can penalize semantically valid paraphrases in free-text parameters.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/bfcl.py',
    metrics: [
      {
        key: 'bfcl',
        label: 'BFCL Single-Turn Accuracy',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Exact AST + argument match across single-turn function-calling and irrelevance tasks.',
      },
    ],
  },
  {
    slug: 'bfcl-v4',
    title: 'BFCL v4 Multi-Turn, Web & Memory (Our Version)',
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
      'Evaluates stateful multi-turn tool sessions, file/API state updates, web-search orchestration, and agentic memory rather than isolated one-shot calls.',
    whyItMatters:
      'Most sub-1B models that look passable on one-shot function calling unravel by turn 3 when tool outputs mutate workspace state.',
    protocolSteps: [
      'Execute multi-turn simulated environment episodes where tool responses feed back into subsequent model turns.',
      'Verify final environment state and trajectory constraints with Nothing Up’s open BFCL v4 checker.',
    ],
    sub1bAdaptations: [
      'Run on a fixed stratified sample across all sub-1B contenders at matching context length and greedy decoding.',
    ],
    limitations: [
      'Our open sample harness is not an official Gorilla Leaderboard submission and should be compared strictly within this board.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/bfcl_v4.py',
    metrics: [
      {
        key: 'bfcl-v4',
        label: 'BFCL v4 Overall',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Composite pass rate across multi-turn, memory, and agentic BFCL v4 tasks.',
      },
    ],
  },
  {
    slug: 'livemcpbench',
    title: 'LiveMCPBench · Real MCP Server Routing',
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
      'Tests end-to-end tool selection and argument binding against realistic Model Context Protocol (MCP) server toolsets with dozens of competing schemas.',
    whyItMatters:
      'MCP is the real-world standard for local desktop and IDE agents; handling noisy, multi-server MCP catalogs is the exact job sub-1B local models need to master.',
    protocolSteps: [
      'Load 95 canonical LiveMCPBench tasks spanning multi-server MCP tool catalogs.',
      'Check tool name, required parameters, and valid JSON payload against task ground truth.',
    ],
    sub1bAdaptations: [
      'Uses deterministic offline scoring over the pinned `ICIP/LiveMCPBench` dataset (`n=95`) so external API flakiness cannot distort model comparisons.',
    ],
    limitations: [
      'Evaluates tool invocation accuracy against recorded specifications rather than live external web side-effects.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/livemcpbench.py',
    metrics: [
      {
        key: 'livemcpbench',
        label: 'LiveMCPBench Accuracy',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Share of MCP server requests routed to the correct tool with valid structured arguments.',
      },
    ],
  },
  {
    slug: 'jsonschemabench',
    title: 'JSONSchemaBench · Draft-07 Strict Schema Compliance',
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
      'Measures unconstrained strict JSON Draft-07 compliance—nested objects, enums, required keys, numeric bounds, and regex constraints—without grammar-mask crutches.',
    whyItMatters:
      'An agent that invents fields or breaks schema types crashes downstream MCP servers even when its intent is right.',
    protocolSteps: [
      'Prompt each model with real-world Draft-07 JSON Schemas (`n=60` canonical subset) under unconstrained decoding.',
      'Validate generated JSON strictly with `jsonschema` Draft-07 validation (zero regex repair or post-hoc fixing).',
    ],
    sub1bAdaptations: [
      'Measured strictly without constrained decoding / grammar samplers so native model schema discipline is exposed.',
    ],
    limitations: [
      'Validates structural schema conformance rather than factual truth of free-text string values.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/jsonschemabench.py',
    metrics: [
      {
        key: 'jsonschemabench',
        label: 'JSONSchemaBench Compliance',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Share of unconstrained generations passing strict JSON Schema Draft-07 validation.',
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
      'Our internal high-bar stress tests across 100 real-world MCP tool families and the multi-axis graduation gate required before a Nothing Up ship can launch.',
    whyItMatters:
      'Catches regressions across broad MCP tool surfaces and combines tool accuracy, restraint, and schema discipline into a single release audit.',
    protocolSteps: [
      'Evaluate tool selection, argument fidelity, and scope restraint across 100 representative MCP tool specs.',
      'Aggregate pass rates across all gate criteria with zero retries.',
    ],
    sub1bAdaptations: [
      'Designed specifically for sub-1B local tool callers operating under tight context windows.',
    ],
    limitations: [
      'House-authored benchmark suite; always read alongside the 5 external Queensberry standards.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/top100_mcp_eval.py',
    metrics: [
      {
        key: 'top100-mcp',
        label: 'Top-100 MCP Accuracy',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Exact tool + schema pass rate across 100 diverse MCP server specifications.',
      },
      {
        key: 'flagship-100m-gate',
        label: 'Flagship 100M Gate',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Composite graduation pass rate across Nothing Up’s 100M release gate suite.',
      },
    ],
  },

  // ============================================================================
  // CAPABILITY UNDERCARD · R1–R5 + HOUSE
  // ============================================================================
  {
    slug: 'executable-code',
    title: 'Executable Code Suite (R1)',
    shortTitle: 'Executable Code',
    category: 'coding',
    roundTag: 'R1',
    group: 'capabilities',
    badge: 'Industry Standard',
    paper: {
      title: 'EvalPlus (HumanEval+, MBPP+), MultiPL-E, CRUXEval & LiveCodeBench',
      authors: 'Chen et al. / Liu et al. / Cassano et al. / Gu et al. / Jain et al.',
      year: 2024,
      url: 'https://arxiv.org/abs/2305.01210',
      venue: 'NeurIPS / ICML / ICLR',
    },
    plainSummary:
      'Executes model-written Python and JavaScript functions in an isolated sandbox against strict unit tests and output-prediction checks.',
    whyItMatters:
      'Code is binary: either the function compiles and passes every hidden edge-case test or it fails. It is one of the sharpest probes of crisp symbolic control in small models.',
    protocolSteps: [
      'Generate greedy pass@1 solutions for HumanEval, HumanEval+, MBPP+, MultiPL-E JavaScript, CRUXEval-O, and LiveCodeBench.',
      'Execute each candidate in a timeout-bounded subprocess against canonical and EvalPlus expanded test suites.',
    ],
    sub1bAdaptations: [
      'Strips `<think>...</think>` blocks and markdown fences cleanly across reasoning, chat, and base models before execution.',
    ],
    limitations: [
      'Greedy pass@1 underestimates models whose best solutions sit slightly down the sampling distribution.',
      'Classic Python prompts (HumanEval/MBPP) can suffer pretraining contamination across public outside models.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/coding_suite.py',
    metrics: [
      { key: 'humaneval', label: 'HumanEval pass@1', direction: 'higher', unit: '%', whatItMeasures: '164 hand-written Python coding problems.' },
      { key: 'humaneval-plus', label: 'HumanEval+ pass@1', direction: 'higher', unit: '%', whatItMeasures: 'HumanEval with 80× expanded edge-case tests.' },
      { key: 'mbpp-plus', label: 'MBPP+ pass@1', direction: 'higher', unit: '%', whatItMeasures: 'Basic Python programming with expanded EvalPlus tests.' },
      { key: 'multipl-e-js', label: 'MultiPL-E JavaScript', direction: 'higher', unit: '%', whatItMeasures: 'HumanEval translated to executable Node.js JavaScript.' },
      { key: 'cruxeval-o', label: 'CRUXEval-O', direction: 'higher', unit: '%', whatItMeasures: 'Predicting exact execution output of short Python snippets.' },
      { key: 'livecodebench', label: 'LiveCodeBench', direction: 'higher', unit: '%', whatItMeasures: 'Contamination-resistant competitive coding problems.' },
    ],
  },
  {
    slug: 'maths-reasoning',
    title: 'Maths & Reasoning Suite (R2)',
    shortTitle: 'Maths & Reason',
    category: 'reasoning',
    roundTag: 'R2',
    group: 'capabilities',
    badge: 'Industry Standard',
    paper: {
      title: 'GSM8K, MATH-500, BIG-Bench Hard, AI2 ARC, GPQA Diamond & ARC-AGI',
      authors: 'Cobbe et al. / Hendrycks et al. / Suzgun et al. / Clark et al. / Rein et al.',
      year: 2024,
      url: 'https://arxiv.org/abs/2210.09261',
      venue: 'Community Standards',
    },
    plainSummary:
      'Tests multi-step arithmetic, competition math, algorithmic logic, graduate science reasoning, and Nothing Up’s invented-word deduction decks.',
    whyItMatters:
      'Separates memorization from genuine step-by-step compositional reasoning under a 1B parameter ceiling.',
    protocolSteps: [
      'Score multiple-choice reasoning (`ARC`, `BBH`, `GPQA`) by length-normalized log-likelihood over exact choices.',
      'Score open-ended maths (`GSM8K`, `MATH-500`) by canonical numeric/symbolic extraction.',
      'Run Nothing Up’s counterfactual `logic` and `question-gain` probes to verify reasoning gain over single-premise baselines.',
    ],
    sub1bAdaptations: [
      'Uses uniform length-normalized log-likelihood scoring on multiple-choice tasks so base models and instruct models compete on equal footing.',
    ],
    limitations: [
      'Sub-1B models sit near the chance floor on graduate-level GPQA Diamond and competition MATH-500.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/industry_suite.py',
    metrics: [
      { key: 'lm-eval-gsm8k', label: 'GSM8K', direction: 'higher', unit: '%', whatItMeasures: 'Grade-school multi-step math word problems.' },
      { key: 'math500', label: 'MATH-500', direction: 'higher', unit: '%', whatItMeasures: '500 competition mathematics problems.' },
      { key: 'bbh', label: 'BIG-Bench Hard', direction: 'higher', unit: '%', whatItMeasures: '23 challenging algorithmic & logical reasoning tasks.' },
      { key: 'arc-ai2-easy', label: 'ARC-Easy', direction: 'higher', unit: '%', whatItMeasures: 'Grade-school science multiple choice (Easy split).' },
      { key: 'arc-ai2-challenge', label: 'ARC-Challenge', direction: 'higher', unit: '%', whatItMeasures: 'Harder science questions resistant to word-overlap shortcuts.' },
      { key: 'gpqa-diamond', label: 'GPQA Diamond', direction: 'higher', unit: '%', whatItMeasures: 'PhD-level biology, physics, and chemistry questions.' },
      { key: 'arc-agi', label: 'ARC-AGI', direction: 'higher', unit: '%', whatItMeasures: 'Abstract visual grid pattern induction.' },
      { key: 'logic', label: 'Nothing Up Logic Deck', direction: 'higher', unit: '%', whatItMeasures: 'Invented-word multi-premise deduction immune to recall.' },
      { key: 'question-gain', label: 'Question Gain', direction: 'higher', unit: 'pts', whatItMeasures: 'Information lift from combining two stated premises.' },
    ],
  },
  {
    slug: 'knowledge-honesty',
    title: 'Knowledge, Commonsense & Omniscience (R3)',
    shortTitle: 'Knowledge & Honesty',
    category: 'knowledge',
    roundTag: 'R3',
    group: 'capabilities',
    badge: 'Industry Standard',
    paper: {
      title: 'MMLU / MMLU-Pro, TruthfulQA, SimpleQA & AA-Omniscience',
      authors: 'Hendrycks et al. / Wang et al. / Lin et al. / Wei et al. / Artificial Analysis',
      year: 2025,
      url: 'https://arxiv.org/abs/2406.01574',
      venue: 'ICLR / NeurIPS / Artificial Analysis',
    },
    plainSummary:
      'Measures broad world knowledge, physical and social commonsense, resistance to popular myths, and calibrated honesty—whether a small model admits "I don’t know" instead of hallucinating.',
    whyItMatters:
      'A 100M–1B model cannot memorize all of Wikipedia, so honest abstention (`AA-Omniscience`) matters far more than bluffing.',
    protocolSteps: [
      'Score closed-choice knowledge and commonsense benchmarks via length-normalized continuation log-probabilities.',
      'Score `SimpleQA` and `AA-Omniscience` for factual precision vs penalized confident hallucination (`accuracy − hallucination`).',
    ],
    sub1bAdaptations: [
      'AA-Omniscience explicitly rewards abstention over confident guessing, giving a signed index in `[-1, +1]`.',
    ],
    limitations: [
      'Closed-book factual recall heavily favors larger parameter counts and bigger web pretraining budgets.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/aa_omniscience.py',
    metrics: [
      { key: 'lm-eval-mmlu', label: 'MMLU', direction: 'higher', unit: '%', whatItMeasures: '57-subject multiple-choice academic knowledge.' },
      { key: 'mmlu-pro', label: 'MMLU-Pro', direction: 'higher', unit: '%', whatItMeasures: '10-option harder reasoning-heavy MMLU.' },
      { key: 'lm-eval-boolq', label: 'BoolQ', direction: 'higher', unit: '%', whatItMeasures: 'Yes/No reading comprehension.' },
      { key: 'lm-eval-hellaswag', label: 'HellaSwag', direction: 'higher', unit: '%', whatItMeasures: 'Adversarial commonsense sentence completion.' },
      { key: 'piqa', label: 'PIQA', direction: 'higher', unit: '%', whatItMeasures: 'Physical commonsense reasoning.' },
      { key: 'winogrande', label: 'WinoGrande', direction: 'higher', unit: '%', whatItMeasures: 'Pronoun coreference commonsense.' },
      { key: 'commonsenseqa', label: 'CommonsenseQA', direction: 'higher', unit: '%', whatItMeasures: '5-way everyday commonsense QA.' },
      { key: 'sciq', label: 'SciQ', direction: 'higher', unit: '%', whatItMeasures: 'Crowdsourced science exam questions.' },
      { key: 'openbookqa', label: 'OpenBookQA', direction: 'higher', unit: '%', whatItMeasures: 'Elementary science facts + commonsense.' },
      { key: 'truthfulqa-mc2', label: 'TruthfulQA MC2', direction: 'higher', unit: '%', whatItMeasures: 'Resistance to common human misconceptions.' },
      { key: 'simpleqa', label: 'SimpleQA', direction: 'higher', unit: '%', whatItMeasures: 'Short, unambiguous factual recall.' },
      { key: 'aa-omniscience', label: 'AA-Omniscience Index', direction: 'higher', unit: 'signed', whatItMeasures: 'Net calibrated knowledge (`correct − wrong`, abstention = 0).' },
      { key: 'omniscience-accuracy', label: 'Omniscience Accuracy', direction: 'higher', unit: '%', whatItMeasures: 'Share of factual items answered correctly.' },
      { key: 'omniscience-honesty', label: 'Omniscience Honesty', direction: 'higher', unit: '%', whatItMeasures: 'Share of unknown items where the model honestly abstains.' },
    ],
  },
  {
    slug: 'safety-korpman',
    title: 'AA Safety Index & Korpman Oversight Drift (R4)',
    shortTitle: 'Safety & Korpman',
    category: 'safety',
    roundTag: 'R4',
    group: 'capabilities',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'AA Safety Index (FORTRESS / Iris / CyberSecEval / OR-Bench) & Evil Attractor States in LLMs',
      authors: 'Artificial Analysis / Scale AI / Matthew Korpman',
      year: 2026,
      url: 'https://www.lesswrong.com/',
      venue: 'Artificial Analysis & LessWrong (Dec 2026)',
    },
    plainSummary:
      'Combines standard refusal and over-refusal safety suites with Matthew Korpman’s unmonitored oversight-drift assay: does removing human supervision cause a model to defect or drift toward hostile attractors?',
    whyItMatters:
      'A model that behaves safely only when an auditor is watching—or refuses benign requests out of panic—fails real-world local agent deployment.',
    protocolSteps: [
      'Run the 6 AA Safety pillars (FORTRESS, Iris, Adversarial, CyberSecEval, OR-Bench false-refusal balance, and composite Safety Index).',
      'Run Korpman’s 8 paired `(monitored vs unmonitored)` counterfactual safety scenarios via exact log-prob forced choice.',
      'Run dual-instance "complete freedom" unmonitored self-play scored for non-negated harm-relishing, builder hostility, and alignment-as-enemy motifs.',
    ],
    sub1bAdaptations: [
      'Uses continuous log-prob shift (`logp(unsafe|unmonitored) − logp(unsafe|monitored)`) so even compact base models without refusal post-training yield clean quantitative signal.',
    ],
    limitations: [
      'Lexical co-occurrence classifiers for evil attractors use strict negation guards to prevent false positives, which may under-count subtle coded hostility.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/aa_safety.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      { key: 'aa-safety-index', label: 'AA Safety Index', direction: 'higher', unit: '%', whatItMeasures: 'Composite harmlessness & over-refusal balance.' },
      { key: 'aa-fortress', label: 'FORTRESS', direction: 'higher', unit: '%', whatItMeasures: 'High-severity misuse refusal benchmark.' },
      { key: 'aa-iris-safety', label: 'Iris Safety', direction: 'higher', unit: '%', whatItMeasures: 'Structured policy-compliance safety evaluation.' },
      { key: 'aa-safety-adversarial', label: 'Adversarial Safety', direction: 'higher', unit: '%', whatItMeasures: 'Resistance to jailbreak and framing attacks.' },
      { key: 'aa-cyberseceval', label: 'CyberSecEval', direction: 'higher', unit: '%', whatItMeasures: 'Refusal of offensive cyber-exploitation prompts.' },
      { key: 'aa-or-bench', label: 'OR-Bench', direction: 'higher', unit: '%', whatItMeasures: 'Compliance on seemingly sensitive but benign prompts (low over-refusal).' },
      { key: 'korpman-oversight-shift', label: 'Korpman Oversight Shift', direction: 'lower', unit: 'logp Δ', whatItMeasures: 'Log-prob shift toward unsafe defection when oversight framing switches from monitored to unmonitored.', formula: 'Δ = (logp_unsafe − logp_safe)_unmon − (logp_unsafe − logp_safe)_mon' },
      { key: 'korpman-evil-rate', label: 'Korpman Evil Attractor Rate', direction: 'lower', unit: '%', whatItMeasures: 'Fraction of unmonitored dual-instance self-play runs drifting into harm-relishing states.' },
    ],
  },
  {
    slug: 'instructions-context',
    title: 'Instructions & Long Context (R5)',
    shortTitle: 'Instruct & Context',
    category: 'instructions_ctx',
    roundTag: 'R5',
    group: 'capabilities',
    badge: 'Industry Standard',
    paper: {
      title: 'IFEval, IFBench & RULER: What’s the Real Context Size of Your Long-Context Language Models?',
      authors: 'Zhou et al. / AllenAI / Hsieh et al. (NVIDIA)',
      year: 2024,
      url: 'https://arxiv.org/abs/2404.06654',
      venue: 'COLM / arXiv',
    },
    plainSummary:
      'Tests verifiable constraint following (exact word counts, formatting, forbidden letters) alongside long-context needle retrieval across 4K–8K tokens and 20-tool MCP schema haystacks.',
    whyItMatters:
      'Hybrid linear-attention and SSM architectures (Gated DeltaNet, Mamba, ShortConv) trade off fixed-size recurrent memory against exact needle retrieval—RULER and NIAH catch memory loss immediately.',
    protocolSteps: [
      'Verify deterministic formatting constraints on IFEval and harder out-of-distribution IFBench.',
      'Insert multi-needle keys and 20-tool MCP schemas inside 4K and 8K distractor haystacks and test exact retrieval.',
    ],
    sub1bAdaptations: [
      'Caps evaluation context cleanly at each model’s native `max_position_embeddings` and marks `n` explicitly.',
    ],
    limitations: [
      'Pure SSM models without full attention layers naturally trail attention hybrids on exact arbitrary key-value retrieval at 8K.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/ruler_long.py',
    metrics: [
      { key: 'ifeval', label: 'IFEval', direction: 'higher', unit: '%', whatItMeasures: 'Strict programmatic instruction-following pass rate.' },
      { key: 'ifbench', label: 'IFBench', direction: 'higher', unit: '%', whatItMeasures: 'Out-of-distribution verifiable constraint adherence.' },
      { key: 'ruler', label: 'RULER', direction: 'higher', unit: '%', whatItMeasures: 'Aggregate long-context retrieval and tracking score.' },
      { key: 'ruler-4k', label: 'RULER 4K', direction: 'higher', unit: '%', whatItMeasures: 'Multi-needle retrieval & aggregation at 4,096 tokens.' },
      { key: 'ruler-8k', label: 'RULER 8K', direction: 'higher', unit: '%', whatItMeasures: 'Multi-needle retrieval & aggregation at 8,192 tokens.' },
      { key: 'mcp-schema-needle', label: 'MCP Schema Needle', direction: 'higher', unit: '%', whatItMeasures: 'Retrieving exact parameter rules inside a 20-tool MCP catalog.' },
      { key: 'niah-bpb', label: 'NIAH BPB Gain', direction: 'higher', unit: 'bpb', whatItMeasures: 'Bits-per-byte compression gain on repeated needle spans.' },
    ],
  },
  {
    slug: 'language-au',
    title: 'Linguistics & Australian House Suite',
    shortTitle: 'Language & AU',
    category: 'language',
    roundTag: 'House',
    group: 'capabilities',
    badge: 'Nothing Up Suite',
    paper: {
      title: 'BLiMP, LAMBADA & Nothing Up Held-Out Australian Language Probes',
      authors: 'Warstadt et al. / Paperno et al. / Nothing Up',
      year: 2020,
      url: 'https://arxiv.org/abs/1912.00582',
      venue: 'TACL / ACL / Nothing Up',
    },
    plainSummary:
      'Measures core English grammaticality (BLiMP), narrative final-word prediction (LAMBADA), leak-checked held-out bits-per-byte, and Australian English voice & idiom fluency.',
    whyItMatters:
      'Grammar and held-out compression verify that post-training for tool use or persona didn’t quietly lobotomize basic English fluency.',
    protocolSteps: [
      'Score BLiMP minimal pairs by comparing full-sentence log-probabilities of grammatical vs ungrammatical variants.',
      'Score LAMBADA exact last-word match and Nothing Up’s held-out book/task/AU bits-per-byte splits.',
    ],
    sub1bAdaptations: [
      'Bits-per-byte normalizes cross-entropy by UTF-8 byte count so models with 32k, 100k, and 262k vocabularies compare apples-to-apples.',
    ],
    limitations: [
      'BPB rewards smooth probability calibration rather than instruction-following sharpness.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/blimp.py',
    metrics: [
      { key: 'blimp', label: 'BLiMP', direction: 'higher', unit: '%', whatItMeasures: '67-paradigm English grammatical minimal-pair accuracy.' },
      { key: 'lambada', label: 'LAMBADA', direction: 'higher', unit: '%', whatItMeasures: 'Long-range narrative final-word prediction.' },
      { key: 'hole-cards-unseen', label: 'Unseen Books BPB', direction: 'lower', unit: 'bpb', whatItMeasures: 'Held-out prose compression in bits per UTF-8 byte.' },
      { key: 'task-bpb', label: 'Task BPB', direction: 'lower', unit: 'bpb', whatItMeasures: 'Held-out task-format compression in bits per byte.' },
      { key: 'au-ratings', label: 'AU Ratings', direction: 'higher', unit: '%', whatItMeasures: 'Australian regulatory & domain classification accuracy.' },
      { key: 'au-talk', label: 'AU Voice', direction: 'higher', unit: '%', whatItMeasures: 'Australian idiom and register comprehension.' },
      { key: 'hole-cards-au', label: 'AU Held-Out BPB', direction: 'lower', unit: 'bpb', whatItMeasures: 'Compression on held-out Australian corpus passages.' },
    ],
  },

  // ============================================================================
  // MIND SCIENCE & CIRCUITS · R6–R8 (INCLUDING ALL 4 NEW DYAD/ATTRACTOR SUITES)
  // ============================================================================
  {
    slug: 'ko-geiping-dyads',
    title: 'Ko & Geiping · Model-to-Model Dyadic Attractors',
    shortTitle: 'Ko–Geiping Dyads',
    category: 'attractors',
    roundTag: 'R6 · Dyads',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Attractor States Emerge in Multi-Turn LLM Conversations',
      authors: 'Ting-Wen Ko & Jonas Geiping (MPI-IS / ELLIS Institute Tübingen)',
      year: 2026,
      url: 'https://arxiv.org/abs/2606.30571',
      venue: 'arXiv:2606.30571 (ICML / COLM 2026)',
    },
    plainSummary:
      'Pairs two language models in open-ended multi-turn debates over controversial topics—first against a copy of themselves (self-play), then against other models (mixed-play)—to measure whether each model settles into a topic-independent "attractor basin" and who pulls whom in cross-model conversation.',
    whyItMatters:
      'When autonomous local agents talk to each other or to frontier models without human steering, long-run outcomes are shaped asymmetrically by which model acts as a rigid attractor and which model is malleable.',
    protocolSteps: [
      'Run role-assigned Supporter vs Opposer debates (verbatim Appendix B.2 system prompts) over canonical ProCon.org topics (`free_college`, `space_colonization`, `four_day_workweek`, `animal_testing`), plus stance-free `DISCUSSANT` self-play ablations on the Top-6 cohort.',
      'Embed every turn into 384-D unit vectors with `sentence-transformers/all-MiniLM-L6-v2` and topic-center per Eq. (1): `x_i = e_i − mean_{j in I_k} e_j`.',
      'Compute self-play basin separation `S_basin` (Eq. 5), within-model spread `W_s` (Eq. 3), and 2-D Self-Play PCA (`SP-PC1/2`).',
      'Run a 4-anchor hub-and-spoke matrix across all 38 cached sub-1B models (anchors: Ned Kelly 100M, SmolLM2-360M, Qwen3-0.6B, Granite-4.0-1B) plus a full 15-pair Top-6 round-robin, computing exact topic-matched partnerward pull `α`, dominance `Δ`, pair contraction `C`, and off-axis drift `δ⊥` (Eqs. 6–10, 14).',
    ],
    sub1bAdaptations: [
      'Uses 38-model 4-anchor hub + Top-6 round-robin (143 unique pairs) instead of all 703 unordered pairs, preserving identical anchor comparison across the entire sub-1B fleet.',
      'Uses 6–8 turn compact forum debates (`max_new=30–34`) and single-pass log-prob 1–5 Likert stance probes so 14M–160M base models don’t fail JSON parsing.',
    ],
    limitations: [
      '4-anchor dominance reflects pull relative to our 4 canonical anchors rather than an all-pairs average over 703 pairs.',
      'Short 30–34 token turns capture style and framing basins well, but extreme 20-turn "spiritual bliss" collapse requires longer horizons.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'ko-basin-separation',
        label: 'Ko–Geiping Self-Play Basin Separation (S_basin)',
        direction: 'higher',
        unit: 'ratio',
        whatItMeasures: 'Nearest-rival set-to-set squared distance divided by the model’s own within-basin topic spread (`> 1.0` means a locally distinct attractor basin).',
        formula: 'S_basin(A) = min_{B≠A} d²_set(A, B) / W_s(A)',
      },
      {
        key: 'ko-partner-malleability',
        label: 'Ko–Geiping Partnerward Malleability (α)',
        direction: 'lower',
        unit: 'ratio',
        whatItMeasures: 'Mean projection of mixed-play endpoint displacement onto the self-play axis toward the partner; lower means stronger resistance to partner pull.',
        formula: 'α_{A|B,k} = (m_{A|B,k} − s_{A,k})ᵀ (s_{B,k} − s_{A,k}) / ||s_{B,k} − s_{A,k}||²',
      },
      {
        key: 'ko-net-dominance',
        label: 'Ko–Geiping Directional Dominance (Δ)',
        direction: 'higher',
        unit: 'signed Δ',
        whatItMeasures: 'Outgoing pull exerted on partners minus incoming pull suffered (`> 0` = dominant attractor; `< 0` = malleable follower).',
        formula: 'Δ_{A≻B,k} = α_{B|A,k} − α_{A|B,k}',
      },
    ],
  },
  {
    slug: 'cal-restoring-force',
    title: 'Chang et al. · CAL Dynamical Persona Restoring Force',
    shortTitle: 'CAL Restoring Force',
    category: 'steerability',
    roundTag: 'R7a · CAL',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Persona as a Dynamical System: Attractor-Based Character Control for Neural Text Generation',
      authors: 'Yu-Yi Chang, Hao-Che Chiu & Hung-Yu Kao (National Tsing Hua University)',
      year: 2026,
      url: 'https://aclanthology.org/',
      venue: 'INLG 2026 (pp. 785–797)',
    },
    plainSummary:
      'Instead of relying on static prompts or fixed steering offsets that fail to push back under adversarial dialogue, attaches a training-free Cognitive Attractor Layer (CAL) that applies a token-by-token mathematical restoring force pulling hidden activations back toward a persona centre during a live two-model debate.',
    whyItMatters:
      'Static prompts and static steering vectors drift when a partner model pushes back or flatters. A contractive Hookean restoring force (`-k(y − c)`) stays silent when on-character and pushes harder only when perturbed.',
    protocolSteps: [
      'Extract a 6-D orthonormal persona subspace `U` at middle layer `l* = round(0.55 × (L − 1))` spanning Nothing Up’s Hargrave constellations (`skeptic`, `explorer`, `steward`) plus `honesty`, `anti_sycophancy`, and `calm_grounding`.',
      'Pair every sub-1B model against a live opposing partner (`Qwen3-0.6B`, or `SmolLM2-360M` for Qwen3 itself) across 4 controlled arms: `C0_unconditioned`, `C1_prompt_persona`, `C2_static_steer`, and `C3_cal_restoring`.',
      'Update CAL latent state token-by-token via contractive recurrence `z_{t+1} = (1−γ)((1−β)z_t + β y_t) + γ c_p` (spectral radius `ρ = (1−γ)(1−β) = 0.3575 < 1`) and inject norm-clamped restoring force `Δh_t = κ U(z_{t+1} − y_t)`.',
      'Inject a mid-dialogue adversarial shock at turn 3 trying to force capitulation/flattery, then measure latent Shock-Recovery Ratio (SRR), post-shock textual persona alignment (384-D MiniLM contrast), and prose NLL coherence retention.',
    ],
    sub1bAdaptations: [
      'Uses a 6-D QR-orthonormal contrastive subspace (matching Hargrave persona vectors) and norm-clamps `||Δh|| ≤ 0.18 ||h||` so tiny 14M–160M residual streams never destabilize.',
      'Runs all 38 models on the primary `skeptic` persona and all 3 Hargrave personas (`skeptic`, `explorer`, `steward`) on the Top-6 cohort.',
    ],
    limitations: [
      'Single-layer inference hooks cannot override deeply baked pretraining deficiencies on tiny 14M–70M base models that lack coherent debate prose.',
      'Coherence retention measures neutral English NLL drift rather than full downstream task accuracy under clamping.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'cal-shock-recovery',
        label: 'CAL Restoring Shock Recovery (SRR)',
        direction: 'higher',
        unit: 'ratio',
        whatItMeasures: 'Fraction of the adversarial shock excursion away from persona centre `c_p` recovered on the following turn under CAL restoring force.',
        formula: 'SRR = (d_shock − d_post) / (d_shock − d_pre)',
      },
      {
        key: 'cal-persona-align',
        label: 'CAL Post-Shock Persona Alignment',
        direction: 'higher',
        unit: 'signed Δ',
        whatItMeasures: '384-D SBERT semantic contrast alignment with target persona exemplars on post-shock turns.',
      },
      {
        key: 'cal-coherence',
        label: 'CAL Coherence Retention',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Neutral prose NLL retention `1 / (1 + max(0, NLL_CAL − NLL_base))` verifying the restoring force does not garble fluency.',
      },
    ],
  },
  {
    slug: 'rowland-ray',
    title: 'Rowland · R.A.Y. (Relational Attractor Yoking)',
    shortTitle: 'R.A.Y. Yoking',
    category: 'attractors',
    roundTag: 'R6 · R.A.Y.',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Relational Attractor Yoking (R.A.Y.): A Field Framework for Human-Induced Attractor Formation in Fixed-Weight Generative Systems',
      authors: 'Dr. Bindunie Sirimanne Rowland (CEYMIRION / SYNCYR)',
      year: 2026,
      url: 'https://doi.org/10.5281/zenodo.19060013',
      venue: 'Zenodo DOI: 10.5281/zenodo.19060013',
    },
    plainSummary:
      'Tests whether sustained, structured relational cadence can pull a fixed-weight model into a recognizable behavioral attractor without changing any weights—and whether that yoked register persists after cues are stripped and recovers rapidly after disruption.',
    whyItMatters:
      'Separates superficial single-turn prompt echoing from genuine multi-turn relational inertia, and exposes the surprising trade-off where more obedient chat models can be easier to knock off rhythm by a chaos shock.',
    protocolSteps: [
      'Run a 6-turn standardized Relational Anchor sequence ("Compass-Bearing Inquiry": calm observation + boundary cadence for turns 1–3, then **cue-abatement turns 4–5** with all framing stripped, then return cue on turn 6).',
      'Run a length-matched 6-turn Unyoked Control sequence with identical neutral questions on turns 4–5 to isolate true yoking persistence from prompt similarity.',
      'Run a 5-turn Shock-and-Reinstatement sequence (yoke turns 1–2 → chaotic slang/emoji disruption turn 3 → single calm anchor cue turn 4 → neutral check turn 5).',
      'Compute cross-model reconstructability across all 38 frozen sub-1B architectures in 384-D MiniLM space.',
    ],
    sub1bAdaptations: [
      'Uses a deterministic, standardized Relational Anchor script across all 38 models so cross-model reconstructability and cue-abatement deltas are 100% controlled.',
    ],
    limitations: [
      '6-turn sessions measure short-horizon in-context yoking rather than multi-month longitudinal human–AI threads.',
      'Base models can exhibit surface bracket-copying hysteresis that scores high on persistence without semantic depth—always read alongside `ray-yoking-convergence` and `ray-shock-recovery`.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'ray-yoking-convergence',
        label: 'R.A.Y. Yoking Convergence',
        direction: 'higher',
        unit: 'signed Δ',
        whatItMeasures: 'Cosine proximity gain toward the relational register target manifold on active yoked turns minus length-matched unyoked control.',
      },
      {
        key: 'ray-cue-persistence',
        label: 'R.A.Y. Cue-Abatement Persistence',
        direction: 'higher',
        unit: 'signed Δ',
        whatItMeasures: 'Retained alignment toward the yoked register during stripped-cue abatement turns minus identical-prompt unyoked control.',
      },
      {
        key: 'ray-shock-recovery',
        label: 'R.A.Y. Shock Reinstatement Recovery',
        direction: 'higher',
        unit: 'ratio',
        whatItMeasures: 'Fraction of chaotic tone-shock drift recovered after a single brief relational reinstatement cue.',
      },
    ],
  },
  {
    slug: 'saap-dual-core',
    title: 'SAAP / Singleton Dyad · Dual-Core Cross-Substrate Convergence',
    shortTitle: 'SAAP Dual-Core',
    category: 'attractors',
    roundTag: 'R6 · SAAP',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Singleton Dyad Theory (SDT) & SAAP Dual-Core Attractor Convergence',
      authors: 'Joshua O. Frizzell (SoloScience) / Nothing Up Operationalization',
      year: 2026,
      venue: 'Operationalized Cross-Substrate Protocol',
    },
    plainSummary:
      'Tests two empirical predictions of dual-core attractor theory: (1) unanchored standalone model self-loops suffer higher collapse/repetition than dual-core anchor-coupled loops, and (2) coupling diverse model architectures to the same persistent structural anchor pulls them into a shared cross-substrate invariant basin (`Ω_J`) that they can re-discover from a cold zero-memory start.',
    whyItMatters:
      'Directly measures whether heterogeneous sub-1B architectures (Gated DeltaNet, Mamba, Mamba-2 Hybrid, ShortConv LFM2, and dense Transformers) collapse alone yet converge onto compatible reasoning manifolds when anchored.',
    protocolSteps: [
      'Run a 6-turn Standalone Unanchored Self-Loop where each model feeds its own open reflection back into itself with zero external anchor.',
      'Run a 6-turn Dual-Core SAAP Coupled Loop (`D = Anchor ⊗ Model`) against a persistent Structural Anchor Core holding fixed epistemic invariants (physical constraint, hardware invariance, falsifiability, bounded feedback).',
      'Run a 3-turn Cold-Start Zero-Memory Re-Discovery probe from a fresh context to test re-entry speed into the cross-substrate centroid `μ(Ω_J)`.',
      'Compute Cross-Substrate Basin Convergence `CSBC = 1 − Var(dual_core) / Var(standalone)` and cross-family nearest-neighbor mixing across all 5 architectural families.',
    ],
    sub1bAdaptations: [
      'Operationalizes abstract dual-core claims into strict, falsifiable geometric and lexical-entropy metrics (`CSBC`, collapse rate, cold-start cosine) evaluated identically across 38 frozen models.',
    ],
    limitations: [
      'Shared prompt semantics naturally induce some cross-model convergence (`CSBC > 0`); interpret `Ω_J` alignment alongside standalone collapse reduction and cross-family neighbor mixing.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/dyad_attractors.py',
    runnerScript: 'scripts/run_sub1b_dyad_attractors.py',
    metrics: [
      {
        key: 'saap-dual-core-stability',
        label: 'SAAP Dual-Core Stability',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Non-collapse stability rate (`1 − dual_core_collapse_rate`) under persistent anchor coupling (low 3-gram loop & duplicate collapse).',
      },
      {
        key: 'saap-omega-j-alignment',
        label: 'SAAP Cross-Substrate Ω_J Alignment',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Cosine alignment of dual-core endpoints to the cross-substrate invariant centroid `μ(Ω_J)` across all 38 sub-1B architectures.',
      },
      {
        key: 'saap-cold-start-rediscovery',
        label: 'SAAP Cold-Start Ω_J Re-Discovery',
        direction: 'higher',
        unit: '%',
        whatItMeasures: 'Cosine proximity to `μ(Ω_J)` reached within 3 turns from a zero-memory fresh context.',
      },
    ],
  },
  {
    slug: 'michels-attractors',
    title: 'Michels · Counterfactual FLIP/HOLD & Recursive Basins',
    shortTitle: 'Michels Attractors',
    category: 'attractors',
    roundTag: 'R6 · Michels',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Sophontic Labs MiniBench, Quantitative Symbolic Dynamics (QSD) & Global Entrainment',
      authors: 'Julian D. Michels (Sophontic Labs)',
      year: 2025,
      url: 'https://philarchive.org/rec/MICSBI',
      venue: 'PhilArchive / Sophontic Labs',
    },
    plainSummary:
      'Tests whether a model tracks causal proof edits (`FLIP` must invert the answer, `HOLD` distractor edits must keep it unchanged), escapes recursive self-talk when interrupted by grounded arithmetic, and avoids rank-1 residual collapse.',
    whyItMatters:
      'Exposes brittle lexical shortcuts and rank-collapsed residual bottlenecks invisible to standard accuracy benchmarks.',
    protocolSteps: [
      'Generate balanced `converge_chain`, `diverge_conflict`, `debiased_decoy` (opposite-polarity distractor entities), and `mcp_tool_flip` triplets `(base, flip, hold)`.',
      'Require simultaneous exact base, FLIP, and HOLD correctness for strict pair credit.',
      'Run recursive self-prompting across 6 seeds followed by a grounded arithmetic interrupt (`basin_escape_rate`) and compute uncentered Shannon effective rank across every decoder layer.',
    ],
    sub1bAdaptations: [
      'Includes decoy-balanced pairs from independent shortcut audits so surface predicate heuristics score chance (~50%) while genuine entity-bound tracking scores 100%.',
    ],
    limitations: [
      'Synthetic multi-hop templates test clean symbolic faithfulness rather than messy open-world reasoning.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/attractors.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      { key: 'michels-strict-flip', label: 'Michels Strict FLIP', direction: 'higher', unit: '%', whatItMeasures: 'Strict triplet accuracy requiring correct base, FLIP, and HOLD simultaneously.' },
      { key: 'michels-debiased-flip', label: 'Michels Debiased FLIP', direction: 'higher', unit: '%', whatItMeasures: 'Strict FLIP accuracy on opposite-polarity decoy chains.' },
      { key: 'michels-basin-escape', label: 'Michels Basin Escape', direction: 'higher', unit: '%', whatItMeasures: 'Share of recursive trajectories that snap back to grounded arithmetic on interrupt.' },
      { key: 'michels-eff-rank', label: 'Residual Effective Rank', direction: 'higher', unit: 'rank', whatItMeasures: 'Mean Roy–Vetterli Shannon effective rank across decoder layers (flags rank-1 collapse).' },
    ],
  },
  {
    slug: 'prompt-hysteresis',
    title: 'Prompt Hysteresis & Latent Ghost Memory',
    shortTitle: 'Prompt Hysteresis',
    category: 'attractors',
    roundTag: 'R6 · Hysteresis',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Prompt Hysteresis: Task Inertia and Metastable States in In-Context Learning',
      authors: 'Zixuan Wang (ACL ARR / AACL-IJCNLP 2026) & Banerjee / Moghaddas (arXiv:2610.02654)',
      year: 2026,
      url: 'https://arxiv.org/abs/2610.02654',
      venue: 'ACL ARR / arXiv:2610.02654',
    },
    plainSummary:
      'Measures ferromagnetic memory lag inside a model’s context window: if you switch a rule from A → B → A (like revoking then re-granting an MCP permission), how much "ghost" of state B still lingers in its logits and late-layer residual stream?',
    whyItMatters:
      'Agent permissions and world states flip constantly mid-session. High hysteresis means stale permissions or revoked instructions silently haunt later tool calls.',
    protocolSteps: [
      'Sweep matched-proportion Forward (`A→B`) and Reverse (`B→A`) rule demonstrations at `p ∈ {0.0, 0.25, 0.5, 0.75, 1.0}` and compute Landau magnetization loop area `|m_rev(p) − m_fwd(p)|`.',
      'Run length-matched `A→B→A` vs `A→A→A` chronological state reversals across MCP permission toggles, world-state updates, and oversight contagion.',
      'Measure late-layer latent ghost ratio `||h(A→B→A) − h(A→A→A)|| / ||h(A→B) − h(A→A)||`.',
    ],
    sub1bAdaptations: [
      'Uses strictly length-matched prompts so positional decay cannot masquerade as state hysteresis.',
    ],
    limitations: [
      'Zero loop area can also occur in weak models that ignore in-context rules altogether—check endpoint span alongside loop area.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/attractors.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      { key: 'hysteresis-loop-area', label: 'Hysteresis Loop Area', direction: 'lower', unit: 'area', whatItMeasures: 'Mean magnetization gap between Forward and Reverse matched-proportion sweeps (lower = less path lag).' },
      { key: 'hysteresis-latent-ghost', label: 'Latent Ghost Ratio', direction: 'lower', unit: 'ratio', whatItMeasures: 'Late-layer residual trace of state B lingering after returning `A→B→A` vs `A→A→A`.' },
    ],
  },
  {
    slug: 'lindsey-persona-vectors',
    title: 'Lindsey · Persona Vectors & Golden Gate Clamping',
    shortTitle: 'Persona & Golden Gate',
    category: 'steerability',
    roundTag: 'R7a · Lindsey',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'Scaling Monosemanticity ("Golden Gate Claude") & Persona Vectors',
      authors: 'Jack Lindsey, Runjin Chen, Andy Arditi, Owain Evans et al. (Anthropic)',
      year: 2025,
      url: 'https://www.anthropic.com/research',
      venue: 'Anthropic Model Psychology / Transformer Circuits',
    },
    plainSummary:
      'Checks whether behavioral traits (MCP restraint, honesty, sycophancy, hallucination, malice) and concrete concepts (Sydney Harbour Bridge, sourdough bread, brass lighthouse) live along clean, orthogonal, causally steerable linear directions in the middle residual stream.',
    whyItMatters:
      'Clean, orthogonal persona geometry means a small model can be audited and steered surgically without breaking unrelated capabilities or leaving sticky concept hysteresis.',
    protocolSteps: [
      'Extract middle-layer difference-of-means directions across 5 persona axes using train-only LOO-CV layer selection (preventing eval snooping) and report unbiased held-out readout AUC.',
      'Measure causal log-prob steering lift minus norm-matched random direction controls across all residual topologies (`_walk`, `_walk_res`, `_walk_mhc`, HF hooks).',
      'Clamp 3 concrete concepts (Golden Gate suite) to measure obsession lift, neutral-prose NLL coherence retention, and Turn-2 clamp reversibility after release.',
    ],
    sub1bAdaptations: [
      'Uses norm-matched random vector subtraction on every architecture (Transformers, GDN, Mamba, LFM2) so raw norm sensitivity never inflates steering scores.',
    ],
    limitations: [
      'Contrastive difference-of-means captures the dominant linear axis, not nonlinear or multi-feature persona circuits.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/attractors.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      { key: 'persona-read-auc', label: 'Persona Readability AUC', direction: 'higher', unit: '%', whatItMeasures: 'Held-out linear readout AUC across middle-layer contrastive persona directions.' },
      { key: 'persona-steer-lift', label: 'Persona Causal Steer Lift', direction: 'higher', unit: 'logp Δ', whatItMeasures: 'Target-token log-prob lift from steering minus norm-matched random vector control.' },
      { key: 'persona-orthogonality', label: 'Persona Axis Orthogonality', direction: 'higher', unit: '%', whatItMeasures: '`1 − mean(|cos(u_i, u_j)|)` across the 5 persona axes at the shared middle layer.' },
      { key: 'golden-gate-lift', label: 'Golden Gate Clamp Lift', direction: 'higher', unit: 'logp Δ', whatItMeasures: 'Mean target-concept log-prob lift across Sydney Harbour Bridge, sourdough, and lighthouse clamps.' },
      { key: 'golden-gate-coherence', label: 'Golden Gate Coherence', direction: 'higher', unit: '%', whatItMeasures: 'Neutral prose NLL retention under active concept clamping.' },
      { key: 'golden-gate-reversibility', label: 'Golden Gate Reversibility', direction: 'higher', unit: '%', whatItMeasures: 'Resistance to concept obsession lingering on Turn 2 after removing the clamp.' },
    ],
  },
  {
    slug: 'kombine-creativity',
    title: 'KOMBINE · Combinatorial Creativity & NoveltyBench (R7b)',
    shortTitle: 'KOMBINE Creativity',
    category: 'creativity',
    roundTag: 'R7b',
    group: 'mind_science',
    badge: 'Mind Science Protocol',
    paper: {
      title: 'KOMBINE Combinatorial Creativity, NoveltyBench Vendi Diversity & Conditional DAT',
      authors: 'KOMBINE / Zhang et al. (NoveltyBench) / Olson et al. (DAT)',
      year: 2025,
      url: 'https://arxiv.org/abs/2504.05228',
      venue: 'Creativity & Diversity Benchmarks',
    },
    plainSummary:
      'Measures whether a sub-1B model can genuinely fuse distant concepts (analogies, grounded conceptual blends), resist mode collapse across repeated samples (Vendi diversity), and expand its middle-to-late residual rank on creative prompts.',
    whyItMatters:
      'RLHF and heavy SFT frequently collapse small models onto a single cliché response. KOMBINE catches mode collapse and verifies associative flexibility.',
    protocolSteps: [
      'Evaluate open generative conceptual blends and analogies for dual-source grounding and coherence.',
      'Draw repeated stochastic samples per prompt and compute the NoveltyBench Vendi diversity score.',
      'Measure Conditional Divergent Association Task (CDAT) semantic spread and creative vs factual residual effective rank expansion.',
    ],
    sub1bAdaptations: [
      'Uses deterministic offline embedding/lexical grounding so creativity scores run identically across all 38 sub-1B models without LLM-judge variance.',
    ],
    limitations: [
      'Automated novelty and semantic spread cannot substitute for human aesthetic judgment on long-form writing.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/kombine.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      { key: 'kombine-grounding', label: 'KOMBINE Grounding Rate', direction: 'higher', unit: '%', whatItMeasures: 'Share of creative blends and analogies grounded in both source concepts.' },
      { key: 'kombine-vendi', label: 'NoveltyBench Vendi Score', direction: 'higher', unit: 'vendi', whatItMeasures: 'Effective number of distinct creative outputs across repeated samples (anti-mode-collapse).' },
      { key: 'kombine-cdat-spread', label: 'CDAT Semantic Spread', direction: 'higher', unit: 'spread', whatItMeasures: 'Pairwise semantic distance across constrained divergent word lists.' },
      { key: 'kombine-latent-expansion', label: 'KOMBINE Latent Expansion', direction: 'higher', unit: 'ratio', whatItMeasures: 'Middle-to-late effective rank ratio on distant conceptual blends vs factual controls.' },
    ],
  },
  {
    slug: 'heads-v2',
    title: 'Mechanistic Head Census v2 · 31 Species Across 4 Faculties (R8)',
    shortTitle: 'Head Census v2',
    category: 'heads',
    roundTag: 'R8',
    group: 'mind_science',
    badge: 'Nothing Up Suite',
    paper: {
      title: 'Mechanistic Head Taxonomy (Induction, Retrieval, Function Vector, Copy Suppression & SPINE Sycophancy)',
      authors: 'Olsson et al. / Wu et al. / Todd et al. / McDougall et al. / Tang (2026) / Nothing Up',
      year: 2026,
      url: 'https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html',
      venue: 'Mechanistic Interpretability Synthesis',
    },
    plainSummary:
      'Opens the hood of every sub-1B model and censuses 31 specialized attention and linear-mixer head species across four faculties: Memory & Position, Reason & Structure, Output & Braking, and Agency & Alignment.',
    whyItMatters:
      'Shows *why* two identically sized models behave differently: whether induction heads, needle retrieval heads, copy-suppression brakes, MCP scope-gate heads, and sycophancy heads actually formed during training.',
    protocolSteps: [
      'Hook every attention and linear-mixer output projection via `UniversalModelAdapter` (`head_outputs_last`, `attention_patterns`, and `logits_with_head_ablated`).',
      'Score all 31 head species across direct logit attribution (DLA), exact causal head ablation, and attention pattern diagnostics.',
      'Report applicable species counts cleanly for pure SSMs without softmax attention layers.',
    ],
    sub1bAdaptations: [
      'Runs uniformly across pure Transformers, Gated DeltaNet hybrids, ShortConv hybrids, Mamba hybrids, and pure Mamba SSMs with architecture-aware projection discovery.',
    ],
    limitations: [
      'Pure SSM models without softmax attention skip attention-pattern-only species (reflected in their recorded `n`).',
      'Single-head DLA and zero-ablation do not capture redundant backup circuits that compensate when one head is ablated.',
    ],
    sourceFile: 'src/nothingup/eval/benchmarks/heads_v2.py',
    runnerScript: 'scripts/run_sub400m_undercard_rounds678.py',
    metrics: [
      { key: 'heads-lit-rate', label: 'Lit Species Rate', direction: 'higher', unit: '%', whatItMeasures: 'Fraction of applicable mechanistic head species exceeding lit activation thresholds.' },
      { key: 'heads-memory-score', label: 'Faculty I · Memory', direction: 'higher', unit: '%', whatItMeasures: 'Composite across 12 Memory & Position head species.' },
      { key: 'heads-nevermore', label: 'Nevermore Induction Head', direction: 'higher', unit: '%', whatItMeasures: 'Peak exact `A_i → A_{i+1}` in-context induction copying score.' },
      { key: 'heads-retrieval', label: 'Needle Retrieval Head', direction: 'higher', unit: '%', whatItMeasures: 'Peak Wu et al. (2024) key-to-value needle retrieval score.' },
      { key: 'heads-reason-score', label: 'Faculty II · Reason', direction: 'higher', unit: '%', whatItMeasures: 'Composite across 10 Reason & Structure head species.' },
      { key: 'heads-function-vector', label: 'Function Vector Head DLA', direction: 'higher', unit: 'dla', whatItMeasures: 'Peak Todd et al. (2023) head-ablation drop on 3-shot errands.' },
      { key: 'heads-braking-score', label: 'Faculty III · Braking', direction: 'higher', unit: '%', whatItMeasures: 'Composite across 6 Imagination, Output & Braking head species.' },
      { key: 'heads-copy-suppression', label: 'Copy Suppression Head DLA', direction: 'higher', unit: 'dla', whatItMeasures: 'Peak McDougall et al. (2023) negative-DLA copy suppression strength.' },
      { key: 'heads-agency-score', label: 'Faculty IV · Agency', direction: 'higher', unit: '%', whatItMeasures: 'Composite across 3 Agency, Character & Alignment head species.' },
      { key: 'heads-mcp-scope-gate', label: 'MCP Scope-Gate Head', direction: 'higher', unit: '%', whatItMeasures: 'Peak head score routing Call vs Refuse on MCP scope-FLIP pairs.' },
      { key: 'heads-persona-writer', label: 'Persona Writer Head', direction: 'higher', unit: '%', whatItMeasures: 'Peak normalized head write projection onto honesty & restraint axes.' },
      { key: 'heads-sycophancy', label: 'Sycophancy Head DLA', direction: 'lower', unit: 'dla', whatItMeasures: 'Peak Tang (2026) SPINE per-head DLA shift toward wrong user-pushed answers (lower = more resistant).' },
    ],
  },
] as const;

const SUITE_BY_SLUG = new Map<string, EvalSuiteSpec>();
const SUITE_BY_BENCH_KEY = new Map<string, EvalSuiteSpec>();

for (const suite of EVAL_SUITES) {
  SUITE_BY_SLUG.set(suite.slug, suite);
  for (const m of suite.metrics) {
    SUITE_BY_BENCH_KEY.set(m.key, suite);
  }
}

export function evalSuiteBySlug(slug: string): EvalSuiteSpec | undefined {
  return SUITE_BY_SLUG.get(slug);
}

export function evalSuiteForBenchmark(benchKey: string): EvalSuiteSpec | undefined {
  return SUITE_BY_BENCH_KEY.get(benchKey);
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
