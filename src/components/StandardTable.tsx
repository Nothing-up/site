// The MCP tool-calling standard as a table: the four checks, each bar, and where Ned Kelly 100M stands. The bars are her
// release gate's. Once any smaller model has been read over a bar, a last column names the smallest that has.
import '@/styles/standard.css';
import { checkStanding, NED_KELLY, pct, short, type StandardCheck, type StandardReading } from '@/lib/records';

const CHECK_EVAL_HREF: Record<string, string> = {
  bfcl_live: '/leaderboard/evals/bfcl#bfcl',
  bfcl_multiturn: '/leaderboard/evals/bfcl-v4#bfcl-v4',
  bfcl_irrelevance: '/leaderboard/evals/when2call#when2call',
  schema_needle_recall: '/leaderboard/evals/instructions-context#mcp-schema-needle',
};

export default function StandardTable({ checks, readings = [], models = [] }: {
  checks: StandardCheck[];
  readings?: StandardReading[];
  models?: { model_key: string; name: string; params_m?: number | null }[];
}) {
  const rows = checks.map((c) => ({ c, ...checkStanding(c, readings, models) }));
  const rivals = rows.some((r) => r.smallest);
  const said = (r: StandardReading) => `${pct(r.value)}${r.n != null ? ` on ${r.n.toLocaleString('en-AU')} questions` : ''}`;
  return (
    <div className="standard bay">
      <div className="scroll">
      <table className="standard-table" data-nosort>
        <caption className="smallcaps">The standard: a model has to pass all four</caption>
        <thead>
          <tr>
            <th scope="col">Check</th>
            <th scope="col">Bar</th>
            <th scope="col"><a className="fleetlb-eval-link" href="/models/ned-kelly">{NED_KELLY}</a></th>
            {rivals ? <th scope="col">Smallest over the bar so far</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ c, flagship, smallest }) => {
            const evalHref = CHECK_EVAL_HREF[c.key];
            return (
              <tr key={c.key}>
                <th scope="row">
                  {evalHref ? (
                    <a className="fleetlb-eval-link" href={evalHref}>{c.name}</a>
                  ) : (
                    c.name
                  )}
                  <span className="standard-about">{c.about}</span>
                </th>
              <td className="standard-bar">{pct(c.target)}</td>
              <td className={flagship ? undefined : 'standard-unread'}>{flagship ? said(flagship) : 'Not read yet'}</td>
              {rivals ? (
                <td>{smallest ? <>{smallest.name} ({short(smallest.params_m * 1e6)})<span className="standard-about">{said(smallest.reading)}</span></> : '–'}</td>
              ) : null}
            </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}
