import { ExternalLink, Scale } from 'lucide-react';
import {
  FIGHT_CARD_BOUTS,
  HONEST_RIVAL_NOTES,
  NED_BOUT_BASELINE,
  SPACE_BOUTS_URL,
  SPACE_GITHUB_URL,
  SPACE_PRESS_URL,
  SPACE_SPEC_URL,
  SPACE_VERIFY_URL,
  SPACE_WEIGHTS_URL,
} from '../lib/spaceConfig';

interface BoutsTabProps {
  onTestBout: (prompt: string) => void;
}

export function BoutsTab({ onTestBout }: BoutsTabProps) {
  return (
    <div className="nk-tab-scroll nk-scroll">
      <div className="nk-container">
        <div>
          <div className="nk-kicker">Matched-n Queensberry MCP Rules · Press Pack v2.6</div>
          <h1 className="nk-h1">9–0 Sub-400M Fight Card &amp; Honest Scorecard</h1>
          <p className="nk-muted" style={{ margin: 0, fontSize: 13 }}>
            Every opponent tested on matched sample sizes with native tool parsers enabled. No
            cherry-picking: losses on BFCL, IFEval, and MATH-500 are listed transparently beside
            every win.
          </p>
        </div>

        <div className="nk-kpi-strip">
          <div className="nk-kpi">
            <strong>9–0</strong>
            <span>Queensberry MCP Decisions</span>
          </div>
          <div className="nk-kpi">
            <strong>US$131.68</strong>
            <span>Direct Compute (US$229.84 all-in)</span>
          </div>
          <div className="nk-kpi">
            <strong>36.8%</strong>
            <span>#1 LiveMCPBench (n=95)</span>
          </div>
          <div className="nk-kpi">
            <strong>66.7%</strong>
            <span>#1 JSONSchemaBench (n=60)</span>
          </div>
        </div>

        <div className="nk-card">
          <div className="nk-kicker" style={{ marginBottom: 8 }}>
            9-Bout Matched-n Ledger
          </div>
          <div className="nk-table-wrap">
            <table className="nk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Model</th>
                  <th>Params</th>
                  <th>Decision</th>
                  <th>When2Call</th>
                  <th>BFCL</th>
                  <th>BFCL v4</th>
                  <th>LiveMCP</th>
                  <th>JSONSchema</th>
                  <th>Live Check</th>
                </tr>
              </thead>
              <tbody>
                <tr className="baseline">
                  <td>—</td>
                  <td>
                    <strong style={{ color: '#eab557' }}>Ned Kelly 100M (Flagship)</strong>
                    <div className="nk-muted" style={{ fontSize: 11, fontFamily: 'var(--font-sans)' }}>
                      Nothing Up · 65.1B tokens · 64.8 MB WebGPU Q4
                    </div>
                  </td>
                  <td>102.6M</td>
                  <td>
                    <span className="nk-badge nk-badge-brass">9–0</span>
                  </td>
                  <td style={{ color: '#6fd69b' }}>{NED_BOUT_BASELINE.when2call}</td>
                  <td>{NED_BOUT_BASELINE.bfcl}</td>
                  <td>{NED_BOUT_BASELINE.bfclV4}</td>
                  <td style={{ color: '#6fd69b' }}>{NED_BOUT_BASELINE.liveMcp}</td>
                  <td style={{ color: '#6fd69b' }}>{NED_BOUT_BASELINE.jsonSchema}</td>
                  <td className="nk-muted" style={{ fontSize: 11 }}>
                    Baseline
                  </td>
                </tr>
                {FIGHT_CARD_BOUTS.map((b) => (
                  <tr key={b.boutNumber}>
                    <td>{b.boutNumber}</td>
                    <td>
                      <strong>{b.opponent}</strong>
                      {b.isBaseCaveat && (
                        <>
                          {' '}
                          <span className="nk-badge nk-badge-warn">Raw Base</span>
                        </>
                      )}
                      <div
                        className="nk-muted"
                        style={{ fontSize: 11, fontFamily: 'var(--font-sans)', marginTop: 2 }}
                      >
                        {b.lab} · {b.note}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{b.params}</td>
                    <td>
                      <span className="nk-badge nk-badge-emerald">WIN {b.scorecard}</span>
                    </td>
                    <td>{b.when2call}</td>
                    <td>{b.bfcl}</td>
                    <td>{b.bfclV4}</td>
                    <td>{b.liveMcp}</td>
                    <td>{b.jsonSchema}</td>
                    <td>
                      {b.testPrompt ? (
                        <button
                          type="button"
                          className="nk-btn nk-btn-sm"
                          onClick={() => onTestBout(b.testPrompt!)}
                        >
                          Test This Bout Live →
                        </button>
                      ) : (
                        <span className="nk-muted" style={{ fontSize: 11 }}>
                          Ledger
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="nk-honest-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Scale size={17} color="#e9a34e" />
            <div className="nk-kicker" style={{ margin: 0, color: '#e9a34e' }}>
              Radical Engineering Honesty
            </div>
          </div>
          <h2 className="nk-h2" style={{ marginTop: 4 }}>
            What a 65 MB Tool Is Actually For (Honest Corner)
          </h2>
          <p style={{ margin: 0, fontSize: 12.5, color: '#cdc4b4' }}>
            Judging a 65 MB edge model on pub trivia is stupid. Even after burning 15–36T tokens
            (US$164k–$291k+ bare spot-GPU floor across the Top 5), no sub-400M model is reliable as a
            general-knowledge oracle. We publish every lower score on our 65.1B, US$131.68 (~AU$200)
            model transparently beside its 9–0 tool-use sweep:
          </p>
          <div className="nk-honest-list">
            {HONEST_RIVAL_NOTES.map((item) => (
              <div key={item.rival} className="nk-honest-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ color: '#eab557' }}>{item.rival}</strong>
                  <span className="nk-mono nk-muted" style={{ fontSize: 11 }}>
                    {item.size}
                  </span>
                </div>
                <div className="nk-mono" style={{ fontSize: 11, color: '#eee6d8', margin: '4px 0' }}>
                  {item.strengths}
                </div>
                <div style={{ color: '#939ea9', fontSize: 11.5 }}>{item.nedComparison}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="nk-card">
          <div className="nk-kicker" style={{ marginBottom: 8 }}>
            Direct Receipts &amp; Reproducibility
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a className="nk-btn" href={SPACE_WEIGHTS_URL} target="_blank" rel="noopener noreferrer">
              Model Weights &amp; SHA-256 <ExternalLink size={12} />
            </a>
            <a className="nk-btn" href={SPACE_PRESS_URL} target="_blank" rel="noopener noreferrer">
              Press Pack (nothingup.org/press) <ExternalLink size={12} />
            </a>
            <a className="nk-btn" href={SPACE_SPEC_URL} target="_blank" rel="noopener noreferrer">
              Full Spec &amp; Receipts <ExternalLink size={12} />
            </a>
            <a className="nk-btn" href={SPACE_BOUTS_URL} target="_blank" rel="noopener noreferrer">
              Live Harbour Bouts <ExternalLink size={12} />
            </a>
            <a className="nk-btn" href={SPACE_VERIFY_URL} target="_blank" rel="noopener noreferrer">
              Open Cost Calculator &amp; Sources <ExternalLink size={12} />
            </a>
            <a className="nk-btn" href={SPACE_GITHUB_URL} target="_blank" rel="noopener noreferrer">
              Apache-2.0 Eval Harness <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
