// The four depth tools, selectable: loop, value residual, U-Net skips and layer sharing. Used by the draft's Depth
// card and the arm designer; every option has its evidence in a help popover.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type DepthValue = {
  loop: number;
  value_residual: boolean;
  unet_skips: boolean;
  share: { every?: number } | null;
};

const loopOff = (n: number): number => Math.max(1, Math.min(16, Math.round(n)));
const shareOff = (n: number): number => Math.max(2, Math.min(96, Math.round(n)));

export default function DepthFields({ value, onChange }: {
  value: DepthValue; onChange: (param: string, value: unknown) => void;
}) {
  const loop = loopOff(value.loop || 1);
  const every = value.share?.every ?? 0;
  const shareMode = every === 0 ? 'none' : [2, 3, 4].includes(every) ? String(every) : 'custom';

  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>loop
        <HelpTip label="What the loop does">
          <b>Loop</b><br />
          Runs the stack again with the same weights: depth without new parameters. On the 3 × 64 base a loop of 2 is six
          passes through three blocks.<br /><br />
          Tested as <span className="mono">juice-loop2</span>: 1.8260 against B’s 1.8224, <b>0.0036 worse</b> than the seed
          spread, and 46 minutes against 32. v0.1 leaves it at 1.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={[1, 2, 3, 4].includes(loop) ? String(loop) : 'custom'} onChange={(e) => e.target.value === 'custom' ? undefined : onChange('model.loop', Number(e.target.value))}>
          {[1, 2, 3, 4].map((n) => <option key={n} value={String(n)}>{n === 1 ? '1 — off' : `${n} — the stack ${n}×`}</option>)}
          {[1, 2, 3, 4].includes(loop) ? null : <option value="custom">{loop} (custom)</option>}
        </Select>
      </label>
      <label className="s grid gap-1"><span>value residual
        <HelpTip label="What value residual does">
          <b>Value residual</b><br />
          Every layer after the first mixes the first layer’s values into its own — ResFormer’s shortcut for the signal.<br /><br />
          Tested as <span className="mono">juice-vres</span>: 1.8220 against B’s 1.8224, <b>+0.0004</b> — inside the noise.
          v0.1 leaves it off.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.value_residual ? 'true' : 'false'} onChange={(e) => onChange('model.value_residual', e.target.value === 'true')}>
          <option value="false">off</option><option value="true">on</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>U-Net skips
        <HelpTip label="What U-Net skips do">
          <b>U-Net skips</b><br />
          Adds early layers’ outputs to late layers’ inputs: a path across the stack without a new layer. At three layers
          there is very little distance to skip.<br /><br />
          There was no 300k arm before <span className="mono">unet-skips@c2</span>; it is queued on the 3 × 64 base with two
          seeds. v0.1 leaves it off until that answers.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.unet_skips ? 'true' : 'false'} onChange={(e) => onChange('model.unet_skips', e.target.value === 'true')}>
          <option value="false">off</option><option value="true">on</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>layer sharing
        <HelpTip label="What layer sharing does">
          <b>Layer sharing</b><br />
          Every N layers reuse one block’s weights (MobileLLM’s block-wise sharing). At three layers, <b>every 2</b> means
          two unique blocks: layers 1 and 2 share. It cannot combine with a per-layer layout, a pattern or an ffn layout.<br /><br />
          <span className="mono">share-every-2@c2</span> is queued on the 3 × 64 base with two seeds; no 300k reading existed
          before it. v0.1 leaves sharing off.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={shareMode} onChange={(e) => {
          const v = e.target.value;
          if (v === 'none') onChange('model.share', null);
          else if (v === 'custom') onChange('model.share', { every: every || 2 });
          else onChange('model.share', { every: Number(v) });
        }}>
          <option value="none">off</option><option value="2">every 2 layers</option><option value="3">every 3 layers</option><option value="4">every 4 layers</option><option value="custom">custom</option>
        </Select>
      </label>
      {shareMode === 'custom' ? (
        <label className="s grid gap-1">every
          <input className={fieldCls('w-full')} type="number" min={2} max={96} value={every || 2} onChange={(e) => onChange('model.share', { every: shareOff(Number(e.target.value)) })} aria-label="share every how many layers" />
        </label>
      ) : null}
    </div>
  );
}
