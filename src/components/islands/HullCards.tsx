// The 400k Charters tab's hull cards (25 November, Justin: "we need cards for each hull, text, training and marks ...
// the training tab can be folded into the charters tab"). The chosen scope is the flagship and its seed: each card has
// the hull, the text it read, how it was trained (pre-training and the post stages) and the marks it came home with.
// Data: /api/class_charters' release.hulls (thorp/release.py `_hull_cards`), read from the voyage's spec, passport and
// latest metric rows; nothing here is typed in.

import { cardCls, emptyCls, tableCls } from '@/lib/ui';

type Hull = { layers?: number | null; width?: number | null; heads?: number | null; head_dim?: number | null; context?: number | null; mixer?: string | null; feed_forward?: string | null; norm?: string | null; positions?: string | null; params?: number | null };
type Text = { recipe?: string | null; passes?: number | null; books?: number | null; tokens?: number | null; unique_tokens?: number | null; corpus?: string | null; opt_in?: string | null };
type Post = { lr?: number; passes?: number; recipe?: string } | undefined;
type Training = { name?: string | null; lr?: number | null; betas?: number[] | null; weight_decay?: number | null; grad_clip?: number | null; precision?: string | null; batch_tokens?: number | null; warmup_steps?: number | null; schedule?: string | null; min_lr_ratio?: number | null; steps?: number | null; tokens_total?: number | null; post?: Record<string, Post> };
type Marks = { books?: number | null; tools?: number | null; reasoning?: number | null; mean?: number | null };
type Card = { name: string; run_id: string; seed: number | null; hull: Hull; text: Text; training: Training; marks: Marks };

const n = (v: number | null | undefined): string => (v == null ? '–' : v.toLocaleString());
const b = (v: number | null | undefined): string => (v == null ? '–' : v.toFixed(4));
const lr = (v: number | null | undefined): string => (v == null ? '–' : String(v));
const file = (v: string | null | undefined): string => (v ? v.split('/').pop() || v : '–');
const big = (v: number | null | undefined): string => (v == null ? '–' : v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : n(v));

export default function HullCards({ hulls, active }: { hulls: Card[] | null; active: boolean }) {
  if (!active) return null;
  return (
    <section className={cardCls(false, 'panel')} id="hullcards">
      <h2>The hulls <span className="note">the flagship and its seed, each card with the four things that make it: the hull, the text it read, how it was trained (pre-training and the post stages) and its marks; the training tab folds in here</span></h2>
      {!hulls?.length ? <div className={emptyCls()}>reading the flagship’s hull cards…</div> : (
        <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))' }}>
          {hulls.map((h) => (
            <section key={h.name} className={cardCls(false, 'gap-1')}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <b className="text-lg">Ned Kelly 400k <span className="s text-muted-foreground">seed {h.seed ?? '–'}</span></b>
                <span className="s mono">{h.name}</span>
              </div>
              <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))' }}>
                <div className="gap-0.5">
                  <div className="note uppercase tracking-[.06em]">the hull</div>
                  <div className="s"><b>{n(h.hull.layers)} layers · {n(h.hull.width)} wide · {n(h.hull.heads)} heads a layer</b></div>
                  <div className="s">{n(h.hull.params)} parameters · context {n(h.hull.context)}</div>
                  <div className="s text-muted-foreground">{h.hull.mixer || '–'} mixer · {h.hull.feed_forward || '–'} · {h.hull.norm || '–'} · {h.hull.positions || '–'}</div>
                </div>
                <div className="gap-0.5">
                  <div className="note uppercase tracking-[.06em]">the text</div>
                  <div className="s"><b>{file(h.text.recipe)} × {n(h.text.passes)}</b></div>
                  <div className="s">{n(h.text.books)} books · {big(h.text.tokens)} tokens ({big(h.text.unique_tokens)} unique)</div>
                  <div className="s text-muted-foreground">corpus {h.text.corpus || '–'}</div>
                  {h.text.opt_in ? <div className="s text-muted-foreground">{h.text.opt_in}</div> : null}
                </div>
                <div className="gap-0.5">
                  <div className="note uppercase tracking-[.06em]">training</div>
                  <div className="s"><b>{h.training.name || '–'} {lr(h.training.lr)}</b> · batch {n(h.training.batch_tokens)} tokens</div>
                  <div className="s">{n(h.training.steps)} steps · {h.training.schedule || '–'} · warmup {n(h.training.warmup_steps)}</div>
                  <div className="s text-muted-foreground">{h.training.precision || '–'} · wd {lr(h.training.weight_decay)} · clip {lr(h.training.grad_clip)} · betas {h.training.betas?.join('/') || '–'}</div>
                  <div className="s"><b>post</b>:</div>
                  <table className={tableCls.table}>
                    <tbody className={tableCls.body}>
                      {Object.entries(h.training.post || {}).map(([k, v]) => (
                        <tr key={k} className={tableCls.row}>
                          <td className={tableCls.td}>{k}</td>
                          <td className={tableCls.td}><span className="s mono">{file(v?.recipe)} × {v?.passes ?? '–'} @ {lr(v?.lr)}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="gap-0.5">
                  <div className="note uppercase tracking-[.06em]">the marks</div>
                  <div className="s"><b className="text-2xl">{b(h.marks.tools)}</b> tools bpb <span className="text-muted-foreground">(the scored one)</span></div>
                  <div className="s">books {b(h.marks.books)} · reasoning {b(h.marks.reasoning)}</div>
                  <div className="s text-muted-foreground">task mean {b(h.marks.mean)} · lower is better</div>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
