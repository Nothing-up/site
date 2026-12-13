// The embedding choices: tied or separate tables, the table's width, and the fixed bias row.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type EmbeddingsValue = {
  embeddings: string;
  embed_dim: number | null;
  biases: string;
};

export default function EmbeddingsFields({ value, onChange }: {
  value: EmbeddingsValue; onChange: (param: string, value: unknown) => void;
}) {
  const dim = value.embed_dim ?? 0;
  const dimMode = dim === 0 ? 'width' : [32, 16].includes(dim) ? String(dim) : 'custom';
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>embedding table
        <HelpTip label="What tied and untied embeddings mean">
          <b>Tied or separate tables</b><br />
          <b>tied</b> is the signed base: one table reads the pieces and writes them. <b>untied</b> gives the output its own
          table, adding a second vocabulary-sized matrix. The literature read for this row says tying cost 0.2 points for
          11.8% of the parameters at 125M, and no 300k voyage has read untied; the base stays tied.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.embeddings || 'tied'} onChange={(e) => onChange('model.embeddings', e.target.value)}>
          <option value="tied">tied — one table reads and writes</option><option value="untied">untied — a table each</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>table width
        <HelpTip label="What the embedding width does">
          <b>Factorised embeddings</b><br />
          <b>width</b> is the hull's: the table is as wide as the residual stream (64). A smaller table (32 or 16) is
          projected up to 64 and back down at the head — ALBERT's factorisation. At 300k the embedding table is half the
          model, so this is the one embedding question with a real trade; <span className="mono">embed-dim32@c2</span> is
          queued, two seeds.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={dimMode} onChange={(e) => {
          const v = e.target.value;
          if (v === 'width') onChange('model.embed_dim', null);
          else if (v === 'custom') onChange('model.embed_dim', dim || 32);
          else onChange('model.embed_dim', Number(v));
        }}>
          <option value="width">width (the hull's 64)</option><option value="32">32 — half the width</option><option value="16">16 — quarter</option><option value="custom">custom</option>
        </Select>
      </label>
      {dimMode === 'custom' ? (
        <label className="s grid gap-1">custom width
          <input className={fieldCls('w-full')} type="number" min={4} max={4096} value={dim || 32} onChange={(e) => onChange('model.embed_dim', Math.max(4, Math.min(4096, Math.round(Number(e.target.value) || 32))))} />
        </label>
      ) : null}
      <label className="s grid gap-1"><span>biases
        <HelpTip label="Why biases are fixed at none">
          <b>Bias terms</b><br />
          The hull has <b>none</b>: the constant a layer adds to its sum is fixed by the harness, not a charter choice, and
          no spec can change it. There is no voyage to queue.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value="none" disabled>
          <option value="none">none — fixed by the hull</option>
        </Select>
      </label>
    </div>
  );
}
