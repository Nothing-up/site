// The feed-forward and normalisation choices, with the evidence for each. The base's feed-forward and norm are signed
// defaults (GELU + LayerNorm); the QK-norm and RMSNorm split arms are queued on v2.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type BlocksValue = {
  feed_forward: string;
  ffn_ratio: number | null;
  moe: { experts?: number; top_k?: number } | null;
  norm: string;
  qk_norm: boolean;
  norm_place: string;
};

export default function BlocksFields({ value, onChange }: {
  value: BlocksValue; onChange: (param: string, value: unknown) => void;
}) {
  const moe = value.moe ?? { experts: 4, top_k: 2 };
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>feed-forward
        <HelpTip label="What the feed-forward choices mean">
          <b>What each block feeds forward</b><br />
          <b>GELU</b> is the signed base. <b>SwiGLU</b> read 1.8052 (+0.0172) and <b>ReLU²</b> 1.8020 (+0.0204) in the
          eight-hour arms — one seed each, so neither is signable yet. A second SwiGLU seed is queued on v2
          (<span className="mono">juice-swiglu@c2-s2</span>). <b>GeGLU</b> has no 300k arm; <b>MoE</b> has none at this size;
          <b>none</b> removes the feed-forward.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.feed_forward || 'gelu'} onChange={(e) => {
          const v = e.target.value;
          onChange('model.feed_forward', v);
          if (v === 'moe' && !value.moe) onChange('model.moe', moe);
        }}>
          <option value="gelu">GELU</option><option value="swiglu">SwiGLU</option><option value="relu2">squared ReLU</option><option value="geglu">GeGLU</option><option value="moe">mixture of experts</option><option value="none">none</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>FFN ratio
        <HelpTip label="What the FFN ratio does">
          <b>Feed-forward width</b><br />
          The dense hidden layer is this multiple of the residual width (4 is the hull's). No 300k arm has read another
          ratio; this is a tuning choice, not a base question.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={0.5} max={16} step={0.5} placeholder="4 (the hull's)" value={value.ffn_ratio ?? ''} onChange={(e) => onChange('model.ffn_ratio', e.target.value === '' ? null : Number(e.target.value))} />
      </label>
      <label className="s grid gap-1"><span>normalisation
        <HelpTip label="What the norm choices mean">
          <b>LayerNorm or RMSNorm</b><br />
          <b>LayerNorm</b> is the signed base. The combined <span className="mono">qknorm</span> arm used RMSNorm + QK-norm and read
          1.7761 (+0.0464), but it changed both parameters. The split arms <span className="mono">blocks-rmsnorm@c2</span> and
          <span className="mono">blocks-qknorm@c2</span> are queued to say which half did it.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.norm || 'layernorm'} onChange={(e) => onChange('model.norm', e.target.value)}>
          <option value="layernorm">LayerNorm</option><option value="rmsnorm">RMSNorm</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>QK-norm
        <HelpTip label="What QK-norm does">
          <b>Query/key normalisation</b><br />
          Normalises each head’s queries and keys before attention, which steadies small models at higher rates. The combined
          qknorm arm won by 0.0464 on one seed; the QK-only arm <span className="mono">blocks-qknorm@c2</span> is queued, two seeds.
          It is off in the v0.1 base until that reads.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.qk_norm ? 'true' : 'false'} onChange={(e) => onChange('model.qk_norm', e.target.value === 'true')}>
          <option value="false">off</option><option value="true">on</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>norm placement
        <HelpTip label="What norm placement means">
          <b>Where the norm sits</b><br />
          <b>pre</b> is the hull's: normalise before each mixer and feed-forward. <b>post</b> normalises after; <b>sandwich</b>
          does both. Both are built, but no 300k voyage has read them; v0.1 keeps pre.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.norm_place || 'pre'} onChange={(e) => onChange('model.norm_place', e.target.value)}>
          <option value="pre">pre</option><option value="post">post</option><option value="sandwich">sandwich</option>
        </Select>
      </label>
      {value.feed_forward === 'moe' ? (
        <label className="s grid gap-1">experts
          <input className={fieldCls('w-full')} type="number" min={2} max={64} value={moe.experts ?? 4} onChange={(e) => onChange('model.moe', { ...moe, experts: Number(e.target.value) })} />
        </label>
      ) : null}
      {value.feed_forward === 'moe' ? (
        <label className="s grid gap-1">top-k
          <input className={fieldCls('w-full')} type="number" min={1} max={moe.experts ?? 4} value={moe.top_k ?? 2} onChange={(e) => onChange('model.moe', { ...moe, top_k: Number(e.target.value) })} />
        </label>
      ) : null}
    </div>
  );
}
