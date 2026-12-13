// The mixer and positions, selectable: what every layer mixes with and how it knows where a piece is. The attention-only
// scaffold is not part of these controls; the arm designer/draft exposes the clear when a pure mixer needs it.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type MixingValue = {
  mixer: string;
  window: number | null;
  mamba: unknown;
  deltanet: unknown;
  positions: string;
  rope_base: number | null;
};

const WINDOWS = [256, 512, 1024];
const clampWindow = (n: number): number => Math.max(1, Math.min(65536, Math.round(n)));

export default function MixingFields({ value, onChange }: {
  value: MixingValue; onChange: (param: string, value: unknown) => void;
}) {
  const window = value.window ?? 0;
  const windowMode = window === 0 ? 'off' : WINDOWS.includes(window) ? String(window) : 'custom';
  const pure = ['mamba2', 'deltanet', 'kda'].includes(value.mixer);

  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>mixer
        <HelpTip label="What the mixer choices mean">
          <b>What each layer mixes with</b><br />
          <b>attention</b> is the base: softmax heads read the sequence. <b>parallel</b> runs attention and Mamba-2 side by
          side in every layer and sums them; it keeps attention, so the four pins and the comparator riddle still hold.
          <b>Mamba-2</b>, <b>DeltaNet</b> and <b>KDA</b> replace attention with a linear mixer; they have no heads, so the
          attention-only pins and riddle must be cleared. <span className="mono">mix-parallel@c2</span>,
          <span className="mono">mix-mamba2@c2</span> and <span className="mono">mix-deltanet@c2</span> are queued against
          <span className="mono">mix-nopin@c2</span>; KDA waits on DeltaNet.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.mixer || 'attention'} onChange={(e) => onChange('model.mixer', e.target.value)}>
          <option value="attention">attention</option>
          <option value="parallel">attention ∥ Mamba-2</option>
          <option value="mamba2">Mamba-2</option>
          <option value="deltanet">Gated DeltaNet</option>
          <option value="kda">Kimi Delta Attention</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>positions
        <HelpTip label="What the position choices mean">
          <b>How a piece knows where it is</b><br />
          <b>rope</b> rotates the queries and keys; it is signed at 300k from the 17-variation census (learned against
          rotary, and the rotary/copy combinations). <b>learned</b> is a position table; <b>alibi</b> is a distance bias;
          <b>nope</b> is none. The last three have no 300k voyage of their own, so there is no new voyage to queue for them
          now; this is a choice to leave at rope.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.positions || 'rope'} onChange={(e) => onChange('model.positions', e.target.value)}>
          <option value="rope">rope</option><option value="learned">learned</option><option value="alibi">ALiBi</option><option value="nope">none</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>attention window
        <HelpTip label="What the attention window does">
          <b>Sliding-window attention</b><br />
          Each piece reads only this many before it. Off means the full 1,024-token context. A window saves attention work and
          is an efficiency choice, not a base question at this size; no 300k arm reads one.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={windowMode} onChange={(e) => {
          const v = e.target.value;
          if (v === 'off') onChange('model.window', null);
          else if (v === 'custom') onChange('model.window', window || 256);
          else onChange('model.window', Number(v));
        }}>
          <option value="off">off — the full context</option>
          {WINDOWS.map((n) => <option key={n} value={String(n)}>last {n}</option>)}
          <option value="custom">custom</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>rope base
        <HelpTip label="What the rope base does">
          <b>Rotary frequency base</b><br />
          The hull's is <b>10,000</b>. Changing it changes which distances the rotation resolves; no 300k arm has read another
          base, so this is a tuning choice, not a base decision.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={100} max={10000000} step={100} placeholder="10000 (the hull's)"
          value={value.rope_base ?? ''} onChange={(e) => onChange('model.rope_base', e.target.value === '' ? null : Number(e.target.value))} />
      </label>
      {pure ? <div className="s text-muted-foreground col-span-full">A pure {value.mixer} has no attention heads: clear the four pins and the comparator riddle, or the model will refuse them.</div> : null}
    </div>
  );
}
