// The 400k's Overview (25 November, Justin: "completely redo this /ships/400k so it aligns with the flagship"). The old
// page was the version/arm inventory of the size; this one is the flagship: what it is, what it read, how it was taught,
// what it came home with, and where the full record lives. Data: /api/class_charters' release (flagship, bpb, hulls).

import { cardCls, emptyCls, tableCls } from '@/lib/ui';

type Hull = { layers?: number | null; width?: number | null; heads?: number | null; context?: number | null; params?: number | null };
type Text = { recipe?: string | null; passes?: number | null; books?: number | null; tokens?: number | null; unique_tokens?: number | null; corpus?: string | null };
type Training = { name?: string | null; lr?: number | null; batch_tokens?: number | null; steps?: number | null; schedule?: string | null; warmup_steps?: number | null; precision?: string | null };
type Marks = { books?: number | null; tools?: number | null; reasoning?: number | null; mean?: number | null };
type Card = { name: string; seed: number | null; hull: Hull; text: Text; training: Training; marks: Marks };
type Release = { flagship?: { name: string; run_id: string; version: number | null; tokeniser: string; recipe: string; passes: number | null; opt_in: string } | null; bpb?: Marks | null; hulls?: Card[] | null } | null;

const n = (v: number | null | undefined): string => (v == null ? '–' : v.toLocaleString());
const b = (v: number | null | undefined): string => (v == null ? '–' : v.toFixed(4));
const big = (v: number | null | undefined): string => (v == null ? '–' : v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : n(v));
const file = (v: string | null | undefined): string => (v ? v.split('/').pop() || v : '–');

export default function SizeFlagshipOverview({ active, release }: { active: boolean; release: Release }) {
  if (!active) return null;
  const fl = release?.flagship || null;
  const hulls = release?.hulls || [];
  const seed1 = hulls[0] || null;
  const seed2 = hulls[1] || null;
  if (!fl || !seed1) return <section className={cardCls(false, 'panel')}><div className={emptyCls()}>reading the flagship…</div></section>;

  return (
    <>
      <section className={cardCls(false, 'panel')} id="flagship">
        <h2>Ned Kelly 400k <span className="note">the flagship: the towing tank — the smallest hull, drawn down the same water again and again, one reading a combination, before anything is taken to sea. This is {fl.name}, charter v{fl.version ?? '–'}, on the aligned three-bucket corpus</span></h2>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))' }}>
          <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">the hull</div><div className="text-lg font-semibold">{n(seed1.hull.layers)} × {n(seed1.hull.width)}</div><div className="s text-muted-foreground">{n(seed1.hull.params)} parameters · {n(seed1.hull.heads)} heads a layer · context {n(seed1.hull.context)}</div></div>
          <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">the text</div><div className="text-lg font-semibold">{file(seed1.text.recipe)} × {n(seed1.text.passes)}</div><div className="s text-muted-foreground">{n(seed1.text.books)} books · {big(seed1.text.tokens)} tokens ({big(seed1.text.unique_tokens)} unique) · corpus {seed1.text.corpus || '–'}</div></div>
          <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">the training</div><div className="text-lg font-semibold">{seed1.training.name || '–'} {seed1.training.lr ?? '–'}</div><div className="s text-muted-foreground">{n(seed1.training.steps)} steps · batch {n(seed1.training.batch_tokens)} · {seed1.training.schedule || '–'} · warmup {n(seed1.training.warmup_steps)}</div></div>
          <div className={cardCls(false, 'gap-0.5')}><div className="note uppercase tracking-[.06em]">the mark</div><div className="text-lg font-semibold">{b(seed1.marks.tools)}</div><div className="s text-muted-foreground">tools bpb, the only figure scored at this size (lower is better)</div></div>
        </div>
        <div className="s text-muted-foreground mt-1">Tokeniser {fl.tokeniser || '–'} · <a className="underline" href="/ships/400k/charters">the hull cards</a> · <a className="underline" href="/ships/400k/scoring">the bpb</a> · <a className="underline" href="/ships/400k/release">the passport and the model card</a></div>
      </section>

      <section className={cardCls(false, 'panel')} id="flagshipseeds">
        <h2>The two seeds <span className="note">the charter's two-seed re-sail: the same hull, text, recipe and marks read twice, so the figures have a noise floor rather than a single number</span></h2>
        <div className="scroll">
          <table className={tableCls.table}>
            <thead className={tableCls.head}><tr className={tableCls.row}>
              <th className={tableCls.th}>seed</th><th className={tableCls.th}>run</th><th className={tableCls.th}>tools bpb</th><th className={tableCls.th}>books bpb</th><th className={tableCls.th}>reasoning bpb</th><th className={tableCls.th}>task mean</th>
            </tr></thead>
            <tbody className={tableCls.body}>
              {hulls.map((h) => (
                <tr key={h.name} className={tableCls.row}>
                  <td className={tableCls.td}><b>{h.seed ?? '–'}</b></td>
                  <td className={tableCls.td}><span className="s mono">{h.name}</span></td>
                  <td className={tableCls.td}><b className="mono">{b(h.marks.tools)}</b></td>
                  <td className={tableCls.td}><span className="mono">{b(h.marks.books)}</span></td>
                  <td className={tableCls.td}><span className="mono">{b(h.marks.reasoning)}</span></td>
                  <td className={tableCls.td}><span className="mono">{b(h.marks.mean)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="s text-muted-foreground mt-1">{seed2 ? `The two seeds differ by ${Math.abs((seed1.marks.tools ?? 0) - (seed2.marks.tools ?? 0)).toFixed(4)} on the tools bpb — the floor under any comparison.` : 'The second seed is not home yet.'}</div>
      </section>

      <section className={cardCls(false, 'panel')} id="flagshipdecision">
        <h2>What this ship decides <span className="note">the 400k is the towing tank, not the teacher: its decision is content and recipe — what the aligned corpus and this small hull can hold — not the tool-calling aim, which is the 7m's</span></h2>
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' }}>
          <div><div className="note uppercase tracking-[.06em]">the claim</div><div className="s">The aligned three-bucket corpus — AU ~26% / neutral ~29% / non-AU Commonwealth ~45% — on a 3×64 hull, read four times, at 3,981 tokens a parameter.</div></div>
          <div><div className="note uppercase tracking-[.06em]">what it is for</div><div className="s">The smallest hull the combinations are tried on: one reading a combination, before anything is taken to sea. The 7m carries the tool-calling aim; the 400k settles the text.</div></div>
          <div><div className="note uppercase tracking-[.06em]">what it is not</div><div className="s">Not the public benchmark ship: the tools bpb is the only scored figure at this size, and the passport reports the blanks rather than hiding them.</div></div>
        </div>
      </section>
    </>
  );
}
