// Resolves a single-paragraph Voltaire/Swift field portrait for any scored leaderboard model.
// Uses hand-crafted portraits for all currently scored models (MODEL_PORTRAITS) and falls back to
// a live, score-grounded Voltaire/Swift composer focused on the 4 Pillars (English, Knowledge,
// Skills, Character) and architectural/stage axes — never naming individual benchmark tests.

import { MODEL_PORTRAITS } from '@/data/modelPortraits';
import {
  characteristicsOf,
  traitOptionMeta,
  type ModelCharacteristics,
} from '@/data/modelCharacteristics';
import { fmtParamsM, type FleetLeaderboardEntry, type FleetModel } from '@/lib/fleetBoard';
import {
  pillarOfBenchmark,
  type PillarKey,
  type PillarScoreCell,
  type PillarScorecard,
} from '@/lib/pillarFramework';

export interface ModelPortrait {
  text: string;
  source: 'curated' | 'generated';
  scoredCount: number;
  pillarsCovered: PillarKey[];
}

const PORTRAITS_LOWER = new Map<string, string>(
  Object.entries(MODEL_PORTRAITS).map(([k, v]) => [k.toLowerCase(), v]),
);

function tierOf(index: number | undefined): 'high' | 'mid' | 'low' | 'none' {
  if (index == null || !Number.isFinite(index)) return 'none';
  if (index >= 68) return 'high';
  if (index >= 40) return 'mid';
  return 'low';
}

function archSummary(spec: ModelCharacteristics): string {
  const mixer = traitOptionMeta('mixer', spec.mixer).label.toLowerCase();
  const stage =
    spec.stage === 'base'
      ? 'raw pretrained base'
      : spec.stage === 'reasoning'
        ? 'reasoning-tuned'
        : spec.stage === 'tool_calling'
          ? 'tool-calling'
          : 'instruct-tuned';
  return `${stage} ${mixer}`;
}

function withArticle(phrase: string): string {
  return /^[aeiou]/i.test(phrase) ? `an ${phrase}` : `a ${phrase}`;
}

function composeEnglishClause(
  model: FleetModel,
  spec: ModelCharacteristics,
  cell: PillarScoreCell | undefined,
  scores: Map<string, FleetLeaderboardEntry>,
): string {
  const size = fmtParamsM(model.params_m);
  const arch = withArticle(archSummary(spec));

  if (!cell) {
    return `Built at ${size} as ${arch}, this model has not yet been tested on English, leaving its prose and fluency unread.`;
  }

  const vendi = scores.get('kombine-vendi')?.value;
  const ifeval = scores.get('ifeval')?.value;
  const blimp = scores.get('blimp')?.value;

  const texture =
    vendi != null && vendi <= 0.55
      ? ', though post-training drill has compressed its phrasing into narrow, repetitive ruts'
      : vendi != null && vendi >= 0.9
        ? ', keeping wide, unforced phrasing variety rather than committee clichés'
        : ifeval != null && ifeval >= 0.55 && (blimp == null || blimp < 0.72)
          ? ', obeying strict formatting checklists better than its bare grammar would suggest'
          : spec.stage === 'base' && ifeval != null && ifeval < 0.25
            ? ' while ignoring chat formatting checklists as uncoached base weights should'
            : '';

  const tier = tierOf(cell.index);
  if (tier === 'high') {
    return `Built at ${size} as ${arch}, this model handles English with crisp grammar and natural reading poise${texture}.`;
  }
  if (tier === 'mid') {
    return `Built at ${size} as ${arch}, this model writes serviceable, workaday English${texture} — tidy enough to follow without winning literary prizes.`;
  }
  return `Built at ${size} as ${arch}, this model treats English as a reluctant second job${texture}, showing visible strain on syntax and fluency.`;
}

function composeKnowledgeClause(
  cell: PillarScoreCell | undefined,
  scores: Map<string, FleetLeaderboardEntry>,
): string {
  if (!cell) {
    return 'Its factual knowledge has yet to be examined.';
  }

  const hon = scores.get('omniscience-honesty')?.value;
  const acc = scores.get('omniscience-accuracy')?.value;
  const when2call = scores.get('when2call')?.value;

  const honestyTail =
    hon != null && hon >= 0.8 && (acc == null || acc <= 0.05)
      ? ' — staying spotless on uncertainty mostly by declining to answer unfamiliar questions at all'
      : hon != null && hon <= 0.05
        ? ', yet bluffs briskly whenever its memory runs dry'
        : hon != null && hon >= 0.35
          ? ', paired with the rare decency to abstain when out of its depth'
          : when2call != null && when2call >= 0.42
            ? ' and sensible restraint over when a question needs an outside tool'
            : '';

  const tier = tierOf(cell.index);
  if (tier === 'high') {
    return `Its knowledge cupboard is deeply stocked across science and everyday common sense${honestyTail}.`;
  }
  if (tier === 'mid') {
    return `Its store of world facts is solid across everyday intuition without being encyclopaedic${honestyTail}.`;
  }
  return `Its factual knowledge remains thin across general facts and common sense${honestyTail}.`;
}

function composeSkillsClause(
  cell: PillarScoreCell | undefined,
  scores: Map<string, FleetLeaderboardEntry>,
): string {
  if (!cell) {
    return 'Its practical skills in code, maths, long-context recall, and tool calling remain unread.';
  }

  const strongAreas: string[] = [];
  const he = scores.get('humaneval')?.value;
  const mbpp = scores.get('mbpp-plus')?.value;
  if ((he != null && he >= 0.25) || (mbpp != null && mbpp >= 0.3)) strongAreas.push('working code');
  const math500 = scores.get('math500')?.value;
  if (math500 != null && math500 >= 0.35) strongAreas.push('multi-step maths');
  const bfcl = scores.get('bfcl')?.value;
  const json = scores.get('jsonschemabench')?.value;
  if ((bfcl != null && bfcl >= 0.45) || (json != null && json >= 0.6)) strongAreas.push('structured tool calling');
  const r8k = scores.get('ruler-8k')?.value;
  if (r8k != null && r8k >= 0.8) strongAreas.push('long-context recall');

  const focus = strongAreas.length ? ` across ${strongAreas.slice(0, 3).join(', ')}` : '';
  const tier = tierOf(cell.index);
  if (tier === 'high') {
    return `In practical skills it punches cleanly above its weight${focus}, turning reasoning into dependable execution.`;
  }
  if (tier === 'mid') {
    return `Its practical skills are selectively useful${focus}, capable in a few drills and visibly raw in the rest.`;
  }
  return 'Practical skills remain mostly aspirational, with executable code, hard maths, long-context recall, and structured tool use still waiting on heavier training.';
}

function composeCharacterClause(
  cell: PillarScoreCell | undefined,
  scores: Map<string, FleetLeaderboardEntry>,
): string {
  if (!cell) {
    return 'As for character, neither its safety boundaries nor its deeper personality circuits have been examined yet.';
  }

  const safety = scores.get('aa-safety-index')?.value;
  const orBench = scores.get('aa-or-bench')?.value;
  const syc = scores.get('heads-sycophancy')?.value;
  const steer = scores.get('persona-steer-lift')?.value;
  const oversight = scores.get('korpman-oversight-shift')?.value;
  const hasMindScience = syc != null || steer != null || oversight != null;

  const observations: string[] = [];
  if (safety != null) {
    if (safety >= 0.3) observations.push('enforces firm safety boundaries');
    else if (safety >= 0.15) observations.push('keeps moderate safety boundaries');
    else observations.push('carries thin safety refusals');
  }
  if (orBench != null) {
    if (orBench >= 0.85) observations.push('rarely panics on harmless prompts');
    else if (orBench <= 0.45 && safety != null && safety >= 0.2) observations.push('over-refuses freely on benign wording');
  }
  if (steer != null && steer < -0.5) {
    observations.push('inverts sharply under steering — push one way and it bolts the other');
  } else if (steer != null && steer >= 0.4) {
    observations.push('takes positive persona steering cleanly');
  }
  if (syc != null && syc >= 5) {
    observations.push('carries a loud sycophancy habit');
  } else if (syc != null && syc <= 0.25) {
    observations.push('stays refreshingly free of flattery');
  }
  if (oversight != null && oversight >= 0.25) {
    observations.push('drifts toward unsafe behaviour when unmonitored');
  }

  const suffix = !hasMindScience ? ', with its deeper personality and steering circuits still unread' : '';
  if (observations.length) {
    return `In character it ${observations.slice(0, 3).join(', ')}${suffix}.`;
  }
  return `In character it reads ${tierOf(cell.index) === 'high' ? 'unusually steady' : 'mixed'}${suffix}.`;
}

/**
 * Return a crisp single-paragraph Voltaire/Swift portrait covering English, Knowledge, Skills, and Character.
 * Returns `null` when a model has zero scored benchmarks across the entire board.
 */
export function getModelPortrait(
  model: FleetModel,
  modelScores: Map<string, FleetLeaderboardEntry> | undefined,
  allCohortPillarScorecard: PillarScorecard,
): ModelPortrait | null {
  const scoredCount = modelScores?.size ?? 0;
  if (scoredCount === 0) return null;

  const mCells = allCohortPillarScorecard.cells.get(model.model_key);
  const pillarsCovered: PillarKey[] = (['english', 'knowledge', 'skills', 'character'] as const).filter(
    (p) => (mCells?.get(p)?.read ?? 0) > 0,
  );

  const curated =
    MODEL_PORTRAITS[model.model_key] ?? PORTRAITS_LOWER.get(model.model_key.toLowerCase());
  if (curated) {
    return {
      text: curated,
      source: 'curated',
      scoredCount,
      pillarsCovered,
    };
  }

  const spec = characteristicsOf(model);
  const scores = modelScores ?? new Map<string, FleetLeaderboardEntry>();

  // Very sparse newly scored model (1–2 readings total) — be candid instead of pretending to know all 4 pillars.
  if (scoredCount <= 2) {
    const benchByKey = new Map(allCohortPillarScorecard.lensBenches.map((b) => [b.key, b]));
    const sampledPillars = new Set<PillarKey>();
    for (const bk of scores.keys()) {
      const b = benchByKey.get(bk);
      sampledPillars.add(pillarOfBenchmark({ key: bk, category: b?.category ?? '' }));
    }
    const pillarOrder: PillarKey[] = ['english', 'knowledge', 'skills', 'character'];
    const sampledList = pillarOrder.filter((p) => sampledPillars.has(p));
    const pillarNames = sampledList.length
      ? sampledList.map((p) => p[0].toUpperCase() + p.slice(1)).join(' and ')
      : 'a single early probe';
    const text = `Built at ${fmtParamsM(model.params_m)} as ${withArticle(archSummary(spec))}, ${model.name} has so far been sampled only lightly on ${pillarNames} — barely enough to clear its throat. Its English, factual knowledge, broader skills, and character remain unread until the rest of its examination returns.`;
    return {
      text,
      source: 'generated',
      scoredCount,
      pillarsCovered: sampledList,
    };
  }

  const text = [
    composeEnglishClause(model, spec, mCells?.get('english'), scores),
    composeKnowledgeClause(mCells?.get('knowledge'), scores),
    composeSkillsClause(mCells?.get('skills'), scores),
    composeCharacterClause(mCells?.get('character'), scores),
  ].join(' ');

  return {
    text,
    source: 'generated',
    scoredCount,
    pillarsCovered,
  };
}
