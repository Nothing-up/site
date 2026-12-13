// The tokeniser choices: how text is cut, how many pieces, byte fallback, what it trains on, and its control marks.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import { Select } from '@/components/ui/select';

export type TokeniserValue = {
  kind: string;
  vocab: number;
  byte_fallback: boolean;
  train_on: string;
  symbols: string[] | null;
};

const VOCABS = [1024, 2048, 4096, 8192, 16384, 32768];
const CONTROL_GROUPS: { name: string; note: string; symbols: string[] }[] = [
  { name: 'Universal', note: 'BOS/EOS/PAD/UNK; every tokeniser family', symbols: ['<bos>', '<eos>', '<pad>', '<unk>'] },
  { name: 'ChatML / OpenAI', note: 'the most common open chat wrapper', symbols: ['<|im_start|>', '<|im_end|>'] },
  { name: 'Llama 3', note: 'header and end-of-turn scheme', symbols: ['<|begin_of_text|>', '<|start_header_id|>', '<|end_header_id|>', '<|eot_id|>', '<|eom_id|>'] },
  { name: 'Mistral', note: 'instruction brackets and sentence marks', symbols: ['[INST]', '[/INST]', '<s>', '</s>'] },
  { name: 'Falcon', note: 'TII tool and thinking markers', symbols: ['<tool_call>', '</tool_call>', '<tool_response>', '</tool_response>', '<schema>', '</schema>', '<thinking>', '</thinking>'] },
  { name: 'DeepSeek reasoning', note: 'open thought and solution markers', symbols: ['<|begin_of_thought|>', '<|end_of_thought|>', '<|begin_of_solution|>', '<|end_of_solution|>'] },
];

export default function TokeniserFields({ value, onChange }: {
  value: TokeniserValue; onChange: (param: string, value: unknown) => void;
}) {
  const vocab = value.vocab || 2048;
  const vocabMode = VOCABS.includes(vocab) ? String(vocab) : 'custom';
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <label className="s grid gap-1"><span>kind
        <HelpTip label="What the tokeniser kinds mean">
          <b>How the text is cut</b><br />
          <b>spm-bpe</b> is the base: byte-pair encoding. <b>spm-unigram</b> is SentencePiece's unigram model; the
          <span className="mono">tok-unigram@c2</span> arm is queued. <b>bytes</b> cuts everything to bytes. The 300k has no
          kind voyage before these.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.kind || 'spm-bpe'} onChange={(e) => onChange('tokeniser.kind', e.target.value)}>
          <option value="spm-bpe">SentencePiece BPE</option><option value="spm-unigram">SentencePiece unigram</option><option value="bytes">bytes</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>pieces
        <HelpTip label="What the vocabulary size does">
          <b>How many pieces</b><br />
          The 300k base uses <b>2,048</b>; 1,024 was read in the 17-variation census, and larger vocabularies make a larger
          embedding table (at this size the table is half the model). 4,096 is a real increase in table size, not a free
          win; no new vocabulary arm is queued.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={vocabMode} onChange={(e) => {
          if (e.target.value === 'custom') return;
          onChange('tokeniser.vocab', Number(e.target.value));
        }}>
          {VOCABS.map((n) => <option key={n} value={String(n)}>{n} pieces</option>)}
          {VOCABS.includes(vocab) ? null : <option value="custom">{vocab} (custom)</option>}
        </Select>
      </label>
      {vocabMode === 'custom' ? (
        <label className="s grid gap-1">custom pieces
          <input className={fieldCls('w-full')} type="number" min={256} max={262144} value={vocab} onChange={(e) => onChange('tokeniser.vocab', Math.max(256, Math.min(262144, Math.round(Number(e.target.value) || 2048))))} />
        </label>
      ) : null}
      <label className="s grid gap-1"><span>byte fallback
        <HelpTip label="What byte fallback does">
          <b>A missing piece is spelled in bytes</b><br />
          Signed <b>true</b> on 12 November. Without it a word the tokeniser never saw cannot be written at all; there is no
          voyage to queue.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.byte_fallback ? 'true' : 'false'} onChange={(e) => onChange('tokeniser.byte_fallback', e.target.value === 'true')}>
          <option value="true">on</option><option value="false">off</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>trained on
        <HelpTip label="What the tokeniser trains on">
          <b>Which text the pieces are learned from</b><br />
          The base tokeniser was trained on <b>lists/ogden-v0.1.csv</b>, but v0.1 reads the doubled text. Training on
          <b>lists/ogden-v0.1-double.csv</b> is the <span className="mono">tok-double@c2</span> arm, two seeds, queued;
          nothing else changes in that arm.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.train_on || 'lists/ogden-v0.1.csv'} onChange={(e) => onChange('tokeniser.train_on', e.target.value)}>
          <option value="lists/ogden-v0.1.csv">the single list</option>
          <option value="lists/ogden-v0.1-double.csv">the doubled list</option>
        </Select>
      </label>
      <div className="col-span-full grid gap-2">
        <div className="s">control symbols
          <HelpTip label="What control symbols are">
            <b>The marks the tokeniser declares</b><br />
            Reserved control tokens for structure, reasoning and tools. They do not change the words, but every declared
            token must be used by the training or SFT data, or it is a wasted row.
          </HelpTip>
        </div>
        <div className="grid gap-2 md:grid-cols-3">
          {CONTROL_GROUPS.map((g) => (
            <div key={g.name} className="rounded-lg border border-border/60 p-2">
              <div className="s"><b>{g.name}</b> <span className="text-muted-foreground">{g.note}</span></div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {g.symbols.map((sym) => {
                  const on = (value.symbols || []).includes(sym);
                  return (
                    <button key={sym} type="button" aria-pressed={on} onClick={() => {
                      const cur = value.symbols || [];
                      onChange('tokeniser.symbols', on ? cur.filter((x) => x !== sym) : [...cur, sym]);
                    }} className={`mono text-xs rounded border px-1.5 py-0.5 ${on ? 'border-primary text-primary' : 'border-border text-muted-foreground'}`}>{sym}</button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="s text-muted-foreground">
          <b>OpenAI</b> is aligned through ChatML and the JSON tool schema. <b>Anthropic</b> publishes no tokeniser and no control-token scheme; align at the message/content-block layer, not in the vocabulary.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input className={fieldCls('w-64')} placeholder="add a custom symbol, e.g. <memory>" onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            const v = (e.target as HTMLInputElement).value.trim();
            if (!v) return;
            const cur = value.symbols || [];
            if (!cur.includes(v)) onChange('tokeniser.symbols', [...cur, v]);
            (e.target as HTMLInputElement).value = '';
          }} />
          <span className="note">selected: {(value.symbols || []).join(' ') || 'none'}</span>
        </div>
      </div>
    </div>
  );
}
