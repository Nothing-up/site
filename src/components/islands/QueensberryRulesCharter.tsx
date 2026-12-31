import { OP70_QUEENSBERRY_FALLBACK } from '@/data/harbourBouts';
import { evalHrefForBenchmark } from '@/lib/evalCatalog';
import type { FleetLeaderboardEntry, FleetLeaderboardResponse } from '@/lib/fleetBoard';

interface RoundSpec {
  round: string;
  benchKey: string;
  fallbackKey: string;
  name: string;
  role: string;
  sampleLabel: string;
  description: string;
  verifiedLeaderFallback: boolean;
}

const QUEENSBERRY_ROUNDS: readonly RoundSpec[] = [
  {
    round: 'R1',
    benchKey: 'when2call',
    fallbackKey: 'when2call',
    name: 'When2Call',
    role: 'Restraint',
    sampleLabel: 'n ≈ 3,650',
    description: 'Knows when not to call a tool when no tool fits or parameters are missing.',
    verifiedLeaderFallback: false,
  },
  {
    round: 'R2',
    benchKey: 'bfcl',
    fallbackKey: 'bfcl',
    name: 'BFCL Single-Turn',
    role: 'Precision',
    sampleLabel: 'n = 300',
    description: 'Picks the right tool and formats clean single-turn arguments.',
    verifiedLeaderFallback: false,
  },
  {
    round: 'R3',
    benchKey: 'bfcl-v4',
    fallbackKey: 'bfcl_v4',
    name: 'BFCL v4',
    role: 'Multi-Turn',
    sampleLabel: 'n = 440 (12 splits)',
    description: 'Overall 11.1% across 12 sub-splits (Multi-Turn 0.0%, Live 15.0%, Irrelevance 85.0%).',
    verifiedLeaderFallback: false,
  },
  {
    round: 'R4',
    benchKey: 'livemcpbench',
    fallbackKey: 'livemcpbench',
    name: 'LiveMCPBench',
    role: 'MCP Specs',
    sampleLabel: 'n = 95',
    description: 'Offline replay of real Model Context Protocol server specs so flaky networks never skew scores.',
    verifiedLeaderFallback: true,
  },
  {
    round: 'R5',
    benchKey: 'jsonschemabench',
    fallbackKey: 'jsonschemabench',
    name: 'JSONSchemaBench',
    role: 'Wire Grammar',
    sampleLabel: 'n = 60',
    description: 'Strict Draft-07 JSON schema conformance with zero hallucinated keys.',
    verifiedLeaderFallback: true,
  },
];

const RING_RULES: readonly { num: string; title: string; body: string }[] = [
  {
    num: 'Rule 1',
    title: 'One Real Variant (1 vs 1)',
    body: 'Multi-variant model families (like Falcon-H1-Tiny-90M or Gemma-3-270M) are fought one published checkpoint at a time — never merged into a composite opponent.',
  },
  {
    num: 'Rule 2',
    title: 'Same Questions & Native Tool Templates',
    body: 'Both corners run on identical sample sizes with every opponent’s official tool wrapper, stop tokens, and chat template enabled (including silent-tool-drop guards where needed).',
  },
  {
    num: 'Rule 3',
    title: 'Open 8-Round Non-Title Undercard',
    body: 'Nothing is hidden. The 8-round Non-Title Undercard covers 37 capability checks (code, maths, safety, instructions, long context & knowledge) plus 40 mind-science, steering, creativity & mechanistic head-census checks inside every bout, on the Sub-400M matrix, and on Ostrom’s Sub-1B matrix.',
  },
];

export interface QueensberryRulesCharterProps {
  nedLiveScores?: Map<string, FleetLeaderboardEntry>;
  board?: FleetLeaderboardResponse | null;
}

export default function QueensberryRulesCharter({ nedLiveScores, board }: QueensberryRulesCharterProps) {
  const isSub400Leader = (round: RoundSpec, nedScore: number): boolean => {
    if (!board) return round.verifiedLeaderFallback;
    let maxOutside: number | null = null;
    for (const s of board.scores) {
      if (s.kind === 'ship') continue;
      if (s.benchmark_key !== round.benchKey) continue;
      if (s.params_m == null || s.params_m > 400) continue;
      if (maxOutside === null || s.value > maxOutside) maxOutside = s.value;
    }
    if (maxOutside === null) return round.verifiedLeaderFallback;
    return nedScore > maxOutside + 1e-6 || (round.verifiedLeaderFallback && Math.abs(nedScore - maxOutside) <= 1e-6);
  };

  return (
    <section className="bay hb-qb-charter" aria-labelledby="hb-qb-heading">
      <div className="hb-qb-compact-bar">
        <div className="hb-qb-compact-title">
          <span className="hb-kicker">Queensberry Rules · 5 MCP Championship Rounds</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <a className="fleetlb-eval-link" href="/press/verify">
            Verify the cost &amp; sources ↗
          </a>
          <a className="fleetlb-eval-link" href="/leaderboard/evals#group-queensberry">
            Methodology &amp; code ↗
          </a>
        </div>
      </div>

      <div className="hb-qb-thesis" style={{ marginBottom: '12px' }}>
        <p>
          <strong>Judging a 65 MB edge model on pub trivia is stupid.</strong> Even after burning 15–36 trillion tokens,
          no sub-400M model is reliable enough as a general-knowledge oracle. A 64.8 MB model inside a browser, phone,
          or field device has one real job: <strong>knowing when to stay quiet, routing live tools cleanly, and emitting
          strict valid JSON.</strong> On that job, Ned Kelly (~AU$200 / US$131.68 direct) went <strong>9–0</strong> against
          rivals whose bare spot-GPU pretraining floor is US$164k–$291k+ (~AU$250k–AU$450k+).
        </p>
      </div>

      <div className="hb-qb-rounds" role="list" aria-label="The five Queensberry championship rounds">
        {QUEENSBERRY_ROUNDS.map((r) => {
          const live = nedLiveScores?.get(r.benchKey);
          const score = live ? live.value : (OP70_QUEENSBERRY_FALLBACK[r.fallbackKey] ?? 0);
          const pct = `${(score * 100).toFixed(1)}%`;
          const nText = live?.n != null ? `n = ${live.n.toLocaleString()}` : r.sampleLabel;
          const leader = isSub400Leader(r, score);
          return (
            <div
              key={r.benchKey}
              role="listitem"
              className={`hb-qb-round-card${leader ? ' is-leader' : ''}`}
              title={r.description}
            >
              <div className="hb-qb-round-top">
                <span className="hb-qb-badge">{r.round}</span>
                <span className="hb-qb-role">{r.role}</span>
              </div>
              <h4 className="hb-qb-round-name">
                <a className="fleetlb-eval-link" href={evalHrefForBenchmark(r.benchKey)} title={`Read how ${r.name} works & inspect code`}>
                  {r.name}
                </a>
              </h4>
              <div className="hb-qb-round-foot">
                <div>
                  <span className="hb-qb-score">{pct}</span>
                  <span className="hb-qb-n">{nText}</span>
                </div>
                {leader ? (
                  <span className="hb-qb-crown">#1 Sub-400M</span>
                ) : (
                  <a className="fleetlb-th-info" href={evalHrefForBenchmark(r.benchKey)}>
                    guide →
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <details className="hb-qb-fold">
        <summary>
          <span id="hb-qb-heading">Why Queensberry Rules for a Small Model?</span>
          <span className="hb-qb-fold-hint">3 Ring Rules · Division Charter</span>
        </summary>
        <div className="hb-qb-fold-body">
          <div className="hb-qb-thesis">
            <p>
              <strong><a className="fleetlb-eval-link" href="/models/ned-kelly">Ned Kelly</a></strong> was built to use
              tools cleanly offline — so official bouts are decided strictly on{' '}
              <strong><a className="fleetlb-eval-link" href="/leaderboard/evals#group-queensberry">five tool-calling &amp; strict JSON rounds</a></strong>.
              The other 37 capability tests and 40 behaviour, honesty &amp; head-census checks sit openly beside them on the{' '}
              <a className="fleetlb-eval-link" href="/models/ned-kelly/leaderboard#sub-400m">Sub-400M matrix</a> and{' '}
              <a className="fleetlb-eval-link" href="/models/ostrom?tab=leaderboard#sub-1b">Ostrom’s Sub-1B matrix</a>.
            </p>
          </div>
          <div className="hb-qb-rules" role="list" aria-label="The three Ring Rules">
            {RING_RULES.map((rule) => (
              <div key={rule.num} role="listitem" className="hb-qb-rule">
                <div className="hb-qb-rule-kicker">{rule.num}</div>
                <h4 className="hb-qb-rule-title">{rule.title}</h4>
                <p className="hb-qb-rule-body">{rule.body}</p>
              </div>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}
