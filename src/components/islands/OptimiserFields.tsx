// The optimiser: AdamW or Muon, the rate, betas, decay, clipping, precision, batch and z-loss. AdamW is signed; the
// no-decay and beta-0.99 arms are queued.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type OptimiserValue = {
  name: string;
  lr: number;
  betas: [number, number];
  weight_decay: number;
  grad_clip: number;
  precision: string;
  batch_tokens: number;
  muon: unknown;
  z_loss: number | null;
};

const BATCHES = [8192, 16384, 32768, 65536];

export default function OptimiserFields({ value, onChange }: {
  value: OptimiserValue; onChange: (param: string, value: unknown) => void;
}) {
  const betas = value.betas || [0.9, 0.95];
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>optimiser
        <HelpTip label="What the optimiser choices mean">
          <b>AdamW or Muon</b><br />
          <b>AdamW</b> is signed. Muon on the matrices read 2.0070, <b>0.1846 worse</b> than B, and lost every card at the
          300k; the base stays AdamW. The other optimiser rows are below.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.name || 'adamw'} onChange={(e) => onChange('optim.name', e.target.value)}>
          <option value="adamw">AdamW</option><option value="adamw+muon">AdamW + Muon</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>peak learning rate
        <HelpTip label="What the learning rate is">
          <b>The peak rate</b><br />
          0.003 is open but tested: 2× on top of qknorm changed nothing (0.0003); half and quarter read 1.955 and 2.005
          against 1.909. Keep 0.003; no new rate arm.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0.000001} max={1} step={0.0005} value={value.lr ?? 0.003} onChange={(e) => onChange('optim.lr', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>beta 1
        <HelpTip label="What the betas do">
          <b>AdamW's two averaging rates</b><br />
          0.9 / 0.95 is the default in every fitout, but it never had a 300k arm. The <span className="mono">opt-betas99@c2</span>
          arm is queued: a slower second moment (0.99) against 0.95, two seeds.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={0.9999} step={0.01} value={betas[0]} onChange={(e) => onChange('optim.betas', [Number(e.target.value), betas[1]])} />
      </label>
      <label className="s grid gap-1"><span>beta 2
        <HelpTip label="What beta 2 does">
          <b>The second moment's rate</b><br />
          0.95 is the base; 0.99 is the long-memory alternative in <span className="mono">opt-betas99@c2</span>. It may
          smooth the small model or lag its changing gradients; the arm says which.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={0.9999} step={0.01} value={betas[1]} onChange={(e) => onChange('optim.betas', [betas[0], Number(e.target.value)])} />
      </label>
      <label className="s grid gap-1"><span>weight decay
        <HelpTip label="What weight decay does">
          <b>Pull to zero</b><br />
          0.1 is the default in every fitout, but it never had a 300k arm. <span className="mono">opt-wd0@c2</span> is
          queued: no decay, two seeds.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.01} value={value.weight_decay ?? 0.1} onChange={(e) => onChange('optim.weight_decay', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>gradient clip
        <HelpTip label="What gradient clipping does">
          <b>The largest gradient norm</b><br />
          Signed at 1.0; no voyage. It is a stability guard, not a tuning knob at this size.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={100} step={0.1} value={value.grad_clip ?? 1} onChange={(e) => onChange('optim.grad_clip', Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>precision
        <HelpTip label="What precision means">
          <b>The arithmetic's number format</b><br />
          bf16 is signed. fp32 is slower and exact; fp16 has a narrower range. No base voyage.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.precision || 'bf16'} onChange={(e) => onChange('optim.precision', e.target.value)}>
          <option value="bf16">bf16</option><option value="fp32">fp32</option><option value="fp16">fp16</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>batch tokens
        <HelpTip label="What batch tokens are">
          <b>Tokens a step reads</b><br />
          32,768 is signed. 8,192 is the content ships' smaller batch; larger batches trade steps for memory. No base voyage.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={BATCHES.includes(value.batch_tokens) ? String(value.batch_tokens) : 'custom'} onChange={(e) => {
          if (e.target.value !== 'custom') onChange('optim.batch_tokens', Number(e.target.value));
        }}>
          {BATCHES.map((n) => <option key={n} value={String(n)}>{n.toLocaleString()} tokens</option>)}
          {BATCHES.includes(value.batch_tokens) ? null : <option value="custom">{value.batch_tokens} (custom)</option>}
        </Select>
      </label>
      <label className="s grid gap-1"><span>z-loss
        <HelpTip label="What z-loss does">
          <b>A penalty on the softmax's normaliser</b><br />
          Off in the base; it can steady the output but is another loss term. No 300k arm, so it stays off.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0} max={1} step={0.0001} placeholder="off" value={value.z_loss ?? ''} onChange={(e) => onChange('optim.z_loss', e.target.value === '' ? null : Number(e.target.value))} />
      </label>
    </div>
  );
}
