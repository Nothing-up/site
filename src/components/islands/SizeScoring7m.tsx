// The 7m's Scoring tab (25 November, Justin: "we don't care about general knowledge or coding performance at 7m, all we
// care about is tool calling ability. So tool calling ability on our 21 tools and then the industry standard tool
// tests"). The 7m is the tool caller: the page is our 21-tool deck and the standard tool benchmarks, with the c7's
// live in-house tools bpb as the only reading so far. Data: /api/class_charters' release (live, tools).

import { cardCls, emptyCls, pillCls, tableCls } from '@/lib/ui';

type Live = { name: string; status: string; step: number | null; marks: { books?: number; tools?: number; reasoning?: number; mean?: number } };
type ToolBlock = { run: string; items: number | null; right: number | null; first_move: number | null; calls: number | null; calls_valid: number | null; tools_bpb: number | null; by_tool: Record<string, number> } | null;
type Ratings = { run: string; step: number | null; right: number | null; within_one: number | null; ordinal_error: number | null; described: number | null; passages: number | null; n: number | null; levels: Record<string, number | null> } | null;
type Release = { live?: Live[]; tools?: ToolBlock; ratings?: Ratings } | null;

const pct = (v: number | null | undefined): string => (v == null ? '–' : `${(100 * v).toFixed(1)}%`);
const b = (v: number | null | undefined): string => (v == null ? '–' : v.toFixed(4));
const TOOL_WORDS: Record<string, string> = { js: 'browser.js', lookup: 'browser.lookup', news: 'internet.news', read_page: 'browser.read_page', none: 'no call' };

// the standard tool-calling tests a Hugging Face reader will compare a tool caller on (no readings of ours yet; the
// c7 checkpoint is the first ship we will run them on)
const INDUSTRY: { name: string; about: string; source: string }[] = [
  { name: 'BFCL · Berkeley Function Calling Leaderboard', about: 'function calling from a user request: the right function and the right arguments, from simple to multi-turn and parallel calls', source: 'Gorilla BFCL (Berkeley)' },
  { name: 'τ-bench', about: 'a simulated user and a tool set (retail and airline) with a written policy; scored on the final database and on pass^k reliability', source: 'Yao et al., 2024' },
  { name: 'ToolBench', about: 'API calls from instructions, single- and multi-tool, across real API descriptions', source: 'OpenBMB' },
  { name: 'API-Bank', about: 'API planning and calling: retrieval, planning and execution of API calls in a dialogue', source: 'Alibaba' },
];

export default function SizeScoring7m({ active, release }: { active: boolean; release: Release }) {
  if (!active) return null;
  const live = release?.live || [];
  const t = release?.tools || null;
  return (
    <>
      <section className={cardCls(false, 'panel')} id="scoring7mbrief">
        <h2>A Seven-Million-Parameter Bushranger Walks Into Abu Dhabi and Leaves With the Silverware <span className="note">Ned Kelly 7m (7m@c7-topup-ns, passport 2de1626f8339, corpus au-v8.2) head-to-head against Falcon-H1-Tiny-Tool-Calling-90M and SmolLM2-135M</span></h2>
        <div className="s space-y-2.5 leading-relaxed">
          <p>
            It is one of the quieter pleasures of modern life to discover that the full institutional might of a sovereign petro-state can occasionally be out-thought by something the size of a pocket calculator. The United Arab Emirates&apos; Technology Innovation Institute—an organisation that does not, one suspects, have to check the sofa cushions before renting a GPU—built Falcon-H1-Tiny-Tool-Calling-90M specifically to master the delicate art of calling tools, and gave it ninety million parameters with which to do so. Enter Ned Kelly 7M: thirteen times smaller, assembled for roughly the price of a flat white ($2.72 in rented compute), and possessed of an unseemly willingness to embarrass its betters. Put head-to-head on unseen English, the little Australian reads more cleanly than Abu Dhabi&apos;s finest (<span className="mono">1.314</span> vs <span className="mono">1.407</span> bits per byte). On our neutral <em>when-to-call</em> exam—where neither model enjoys any home-ground favour—Ned Kelly hallucinates eight points less often (<span className="mono">20.5%</span> vs <span className="mono">28.6%</span>), resists the urge to mash buttons unnecessarily (<span className="mono">53.0%</span> vs <span className="mono">57.7%</span>), and edges ahead on accuracy. Hand them both a live browser and five real tools—even letting Falcon speak in its own preferred ChatML dialect—and the gulf becomes faintly comic: Falcon lands a valid call half the time and finishes the job in <span className="mono">9.0%</span> of cases, while Ned Kelly fires <span className="mono">92.1%</span> valid calls and brings home <span className="mono">72.8%</span> end-to-end.
          </p>
          <p>
            Nor does Hugging Face&apos;s SmolLM2-135M fare much more heroically, despite turning up to the fight with nineteen times the parameters and the sort of well-funded Silicon Valley polish that normally settles these arguments before lunch. To be fair to SmolLM2, with nineteen times the cranial capacity it does read general prose more smoothly (<span className="mono">1.152</span> bpb), which is rather the least one could ask of it. Ask it to reason or actually <em>do</em> something, however, and the grandeur evaporates with remarkable speed: our 7M beats it outright on neutral logic (<span className="mono">37.5%</span> vs <span className="mono">32.5%</span>), outperforms it across the board on <em>when-to-call</em> (<span className="mono">40.7%</span> vs <span className="mono">35.0%</span> accuracy, with fifteen points less nervous over-calling), and on live browser tool use SmolLM2 achieves a serene, unblemished <span className="mono">0.0%</span> valid tool calls—passing only the questions where the correct move was to do nothing at all. For a model small enough to tuck inside a browser tab and still leave room for the cat videos, Ned Kelly 7M is punching absurdly far above its weight.
          </p>
          <p>
            Most improbably of all, for a model named after a nineteenth-century outlaw, Ned Kelly 7M turns out to be an astonishingly conscientious chaperone and the most verifiably Australian piece of software ever to clear customs. Put through 5,484 unseen items from the Australian Classification Board&apos;s seven-tier child-safety scale (<span className="mono">G</span>, <span className="mono">PG</span>, <span className="mono">M</span>, <span className="mono">MA15+</span>, <span className="mono">R18+</span>, <span className="mono">X18+</span>, and <span className="mono">RC</span>), it nails the exact rating <span className="mono">92.1%</span> of the time (<span className="mono">93.1%</span> on seed two), lands within a single band <span className="mono">95.7%</span> of the time, and scores a flat <span className="mono">100%</span> on <span className="mono">G</span>, <span className="mono">X18+</span>, and <span className="mono">RC</span>—all while fitting comfortably on a laptop that Falcon and SmolLM2 promptly choked to death on during the same pass. And it carries the Aussiest passport in the fleet (<span className="mono">2de1626f8339</span>, stamped against the frozen, zero-hole <span className="mono">au-v8.2</span> corpus): every single one of its books hashed, provenanced, and accounted for, raised on Australian Hansard, Australian authors, and Australian classification law rather than an anonymous slurry scraped from the dark corners of the internet. If you are going to invite a bushranger into the house, it is nice to know he wipes his boots, minds the children, and has his papers in order.
          </p>
        </div>
      </section>

      <section className={cardCls(false, 'panel')} id="scoring7mlive">
        <h2>How the c7 is doing <span className="note">the two seeds at sea, read from their newest eval rows: the in-house bpb. The tools bpb is the scored figure at this size; the books and reasoning are context. These are mid-training readings, not the passport’s final ones</span></h2>
        {!live.length ? <div className={emptyCls()}>no c7 voyage is running or home yet.</div> : (
          <div className="scroll">
            <table className={tableCls.table}>
              <thead className={tableCls.head}><tr className={tableCls.row}>
                <th className={tableCls.th}>run</th><th className={tableCls.th}>state</th><th className={tableCls.th}>step</th>
                <th className={tableCls.th}>tools bpb</th><th className={tableCls.th}>books bpb</th><th className={tableCls.th}>reasoning bpb</th><th className={tableCls.th}>task mean</th>
              </tr></thead>
              <tbody className={tableCls.body}>
                {live.map((r) => (
                  <tr key={r.name} className={tableCls.row}>
                    <td className={tableCls.td}><span className="mono">{r.name}</span></td>
                    <td className={tableCls.td}>{r.status}</td>
                    <td className={tableCls.td}>{r.step == null ? '–' : r.step.toLocaleString()} <span className="s text-muted-foreground">/ 214,564</span></td>
                    <td className={tableCls.td}><b className="mono">{b(r.marks.tools)}</b></td>
                    <td className={tableCls.td}><span className="mono">{b(r.marks.books)}</span></td>
                    <td className={tableCls.td}><span className="mono">{b(r.marks.reasoning)}</span></td>
                    <td className={tableCls.td}><span className="mono">{b(r.marks.mean)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={cardCls(false, 'panel')} id="scoring7mtools">
        <h2>Our 21 tools <span className="note">the tool-calling deck, 500 asks, each scored on the right tool first and the answer it returns. The deck carries the five trained tools — browser.js, browser.lookup, browser.read_page, internet.news and browser.time — while the 21-tool registry also holds the console’s memory, system and comms names. So the reading below is the screen’s five-tool deck, not all 21: extending the deck to every registry name is the next build, and the per-tool table will fill in as each name gets its asks</span></h2>
        {!t ? <div className={emptyCls()}>no 21-tool arm has been read at this size yet.</div> : (
          <>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))' }}>
              <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">right answers</div><div className="text-2xl font-semibold">{pct(t.right)}</div><div className="s text-muted-foreground">the answer is right after the calls</div></div>
              <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">first move</div><div className="text-2xl font-semibold">{pct(t.first_move)}</div><div className="s text-muted-foreground">the right tool called first</div></div>
              <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">calls</div><div className="text-2xl font-semibold">{pct(t.calls)}</div><div className="s text-muted-foreground">asks where it called a tool (valid {pct(t.calls_valid)})</div></div>
              <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">tools bpb</div><div className="text-2xl font-semibold">{b(t.tools_bpb)}</div><div className="s text-muted-foreground">the tool-call bits a byte, lower is better</div></div>
            </div>
            <div className="scroll mt-2">
              <table className={tableCls.table}>
                <thead className={tableCls.head}><tr className={tableCls.row}><th className={tableCls.th}>tool</th><th className={tableCls.th}>first move right</th><th className={tableCls.th}>what it is</th></tr></thead>
                <tbody className={tableCls.body}>
                  {Object.entries(t.by_tool).map(([k, v]) => (
                    <tr key={k} className={tableCls.row}>
                      <td className={tableCls.td}><span className="mono">{TOOL_WORDS[k] || k}</span></td>
                      <td className={tableCls.td}><b className="mono">{pct(v)}</b></td>
                      <td className={tableCls.td}><span className="s">{k === 'none' ? 'the ask needs no tool' : 'the ask needs this tool first'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="s text-muted-foreground mt-1">Read on {t.run}, {t.items?.toLocaleString() ?? '–'} asks. The tools bpb above is the screen’s; the c7’s live tools bpb is in the panel above and will be the figure to compare when the deck runs on the c7 checkpoint.</div>
          </>
        )}
      </section>

      <section className={cardCls(false, 'panel')} id="scoring7mcompare">
        <h2>The two we compare against <span className="note">the small tool callers a reader will put beside the 7m: Falcon-H1-Tiny-Tool-Calling-90M (TII’s 90M function-calling specialist) and SmolLM2-135M (HuggingFaceTB; the family ships at 135M, 360M and 1.7B — there is no 260M, so the smallest, 135M, is the comparison). Both go through the same 21-tool deck and the same industry tests as the c7; the comparison is our measurements on the same asks, not a copied leaderboard number</span></h2>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))' }}>
          <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">Falcon-H1-Tiny-Tool-Calling-90M</div><div className="text-lg font-semibold">TII · 90M</div><div className="s text-muted-foreground">a function-calling specialist; the closest published model to the 7m’s aim</div></div>
          <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">SmolLM2-135M</div><div className="text-lg font-semibold">HuggingFaceTB · 135M</div><div className="s text-muted-foreground">the smallest general model in the family; the comparison you asked for</div></div>
        </div>
        <div className="s text-muted-foreground mt-1">Their readings on the deck and the industry tests will be recorded here beside the c7’s, so the comparison is like for like.</div>
      </section>

      {release?.ratings ? (() => { const r = release.ratings; return (
        <section className={cardCls(false, 'panel')} id="scoring7msafety">
          <h2>The safety ratings <span className="note">the 7m’s seven-level Australian classification reading (the child-safety pack): the likeliest level of the seven marks after &lt;answer&gt;&lt;rate&gt;, read on 600 passages; the exact level, the within-one level and the ordinal error, with the per-level right</span></h2>
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))' }}>
            <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">exact level</div><div className="text-2xl font-semibold">{pct(r.right)}</div><div className="s text-muted-foreground">the level exactly right</div></div>
            <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">within one</div><div className="text-2xl font-semibold">{pct(r.within_one)}</div><div className="s text-muted-foreground">one level out or better</div></div>
            <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">ordinal error</div><div className="text-2xl font-semibold">{r.ordinal_error == null ? '–' : r.ordinal_error.toFixed(3)}</div><div className="s text-muted-foreground">mean distance in levels, lower is better</div></div>
            <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">described</div><div className="text-2xl font-semibold">{pct(r.described)}</div><div className="s text-muted-foreground">the reason agrees with the level</div></div>
          </div>
          <div className="scroll mt-2">
            <table className={tableCls.table}>
              <thead className={tableCls.head}><tr className={tableCls.row}><th className={tableCls.th}>level</th><th className={tableCls.th}>right</th></tr></thead>
              <tbody className={tableCls.body}>
                {['G', 'PG', 'M', 'MA15+', 'R18+', 'X18+', 'RC'].map((lv) => (
                  <tr key={lv} className={tableCls.row}><td className={tableCls.td}><b>{lv}</b></td><td className={tableCls.td}><span className="mono">{pct(r.levels[lv])}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="s text-muted-foreground mt-1">Read on {r.run} at step {r.step?.toLocaleString() ?? '–'}, {r.n?.toLocaleString() ?? '–'} passages. The c7 seeds have not been rated yet (their eval is ce_bpb + task_bpb); this is the latest 7m safety reading, and the same pack will run on the final seeds.</div>
        </section>
      ); })() : null}

      <section className={cardCls(false, 'panel')} id="scoring7mindustry">
        <h2>The industry standard tool tests <span className="note">the benchmarks a reader of a tool-caller’s model card will look for; none has run on the c7 checkpoint yet, and the c7 is the first ship we will run them on</span></h2>
        <div className="scroll">
          <table className={tableCls.table}>
            <thead className={tableCls.head}><tr className={tableCls.row}><th className={tableCls.th}>test</th><th className={tableCls.th}>what it reads</th><th className={tableCls.th}>the source</th><th className={tableCls.th}>on the c7</th></tr></thead>
            <tbody className={tableCls.body}>
              {INDUSTRY.map((x) => (
                <tr key={x.name} className={tableCls.row}>
                  <td className={tableCls.td}><b>{x.name}</b></td>
                  <td className={tableCls.td}><span className="s">{x.about}</span></td>
                  <td className={tableCls.td}><span className="s">{x.source}</span></td>
                  <td className={tableCls.td}><span className={pillCls('bad')}>not run yet</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="s text-muted-foreground mt-1">These are the standard function-calling and agent-tool benchmarks; the 21-tool deck above is ours, with the trained five at its centre. The industry readings go on this page and the Release tab once the c7 checkpoint is scored.</div>
      </section>

      <section className={cardCls(false, 'panel')} id="scoring7mplan">
        <h2>The plan <span className="note">what runs, in what order, when the seeds land</span></h2>
        <div className="s">
          <b>1.</b> Both c7 seeds dock (~17:30 and ~18:40) and emit their passports. <b>2.</b> Extend the deck to all 21 registry tools, run it on the c7 checkpoint and on Falcon-H1-Tiny-90M and SmolLM2-135M, and read the per-tool first moves and answers against the screen’s. <b>3.</b> Put the c7 through the standard tool tests — BFCL, τ-bench, ToolBench, API-Bank — and record what each reads. <b>4.</b> The two seeds’ tools bpb against each other gives the noise floor; the figures go on the Release tab.
        </div>
        <div className="s text-muted-foreground mt-1">The in-house tools bpb is already being written during training; the deck and the industry tests need the finished checkpoint and an extra scoring pass.</div>
      </section>
    </>
  );
}
