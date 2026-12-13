// What the ship reads: recipe, passes, order, cleaning, the refuse list and the note. The base's reading was decided
// for v2 (the doubled text, four passes, shuffled, unwrap-v2); the cleaning arm is queued.

import { fieldCls, selectCls } from '@/lib/ui';
import HelpTip from './HelpTip';
import ContentPlanner from './ContentPlanner';
import StagesEditor, { type Stage } from './StagesEditor';
import { Select } from '@/components/ui/select';

export type ReadingValue = {
  recipe: string;
  passes: number;
  order: string;
  clean: string;
  refuse: string[];
  opt_in: string | null;
  stages: unknown;
  turns: unknown;
  first: string | null;
  first_repeats: number | null;
};

export default function ReadingFields({ value, onChange, preset }: {
  value: ReadingValue; onChange: (param: string, value: unknown) => void; preset?: string;
}) {
  const recipe = value.recipe || 'lists/ogden-v0.1-double.csv';
  const clean = value.clean || 'unwrap-v2';
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))' }}>
      <div className="col-span-full">
        <StagesEditor value={(value.stages as Stage[]) || []} onChange={(next) => onChange('data.stages', next)} />
      </div>
      {Array.isArray(value.stages) && value.stages.length ? null : (
      <label className="s grid gap-1"><span>recipe
        <HelpTip label="What the recipe is">
          <b>The list of books the ship reads</b><br />
          v0.1 reads the <b>doubled</b> text, decided for v2: it read −0.039 against the single list on two seeds for
          twice the tokens. The single list is there for comparison; no new recipe arm is queued.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={recipe} onChange={(e) => onChange('data.recipe', e.target.value)}>
          <option value="lists/ogden-v0.1-double.csv">the doubled list</option>
          <option value="lists/ogden-v0.1.csv">the single list</option>
        </Select>
      </label>
      )}
      <label className="s grid gap-1"><span>passes
        <HelpTip label="How many passes">
          <b>Times over the recipe</b><br />
          Four is the base. Eight passes read −0.02 for twice the tokens in the eight-hour report; more passes of the same
          text are not the way to spend the 300k's budget. No new passes arm is queued.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} type="number" min={1} max={100000} value={value.passes || 4} onChange={(e) => onChange('data.passes', Math.max(1, Math.round(Number(e.target.value) || 4)))} />
      </label>
      <label className="s grid gap-1"><span>order
        <HelpTip label="What the reading order does">
          <b>How the pieces arrive</b><br />
          <b>shuffled</b> is signed. <b>sequential</b> reads a list straight through; <b>curriculum</b> orders the stages.
          Neither has a 300k arm; the base stays shuffled.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={value.order || 'shuffled'} onChange={(e) => onChange('data.order', e.target.value)}>
          <option value="shuffled">shuffled</option><option value="sequential">sequential</option><option value="curriculum">curriculum</option>
        </Select>
      </label>
      <label className="s grid gap-1"><span>cleaning
        <HelpTip label="What cleaning does">
          <b>The cleaner's standard</b><br />
          The base reads <b>unwrap-v2</b>. <b>unwrap-v1</b> is the earlier cleaner; it differs on wrapped lines. The
          <span className="mono">read-clean-v1@c2</span> arm is queued, two seeds, to say whether v2 is the right standard.
        </HelpTip>
      </span>
        <Select className={selectCls('w-full')} value={clean} onChange={(e) => onChange('data.clean', e.target.value)}>
          <option value="unwrap-v2">unwrap-v2</option><option value="unwrap-v1">unwrap-v1</option>
        </Select>
      </label>
      <label className="s grid gap-1 col-span-full"><span>never read
        <HelpTip label="What the refuse list is">
          <b>The lists the ship must never read</b><br />
          The three hole-card lists are evaluation material; they are excluded so the books cannot contaminate the
          measurement. This is a safety rule, not a base experiment.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} value={(value.refuse || []).join(', ')} onChange={(e) => onChange('data.refuse', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} />
      </label>
      <label className="s grid gap-1 col-span-full"><span>more-text note
        <HelpTip label="What the opt-in note is">
          <b>The note a voyage carries for reading beyond the base</b><br />
          v0.1's note says it reads Ogden v0.1 and as much again of the books Ogden v0.2 added. The doubled recipe is how
          that is done; the note is the record, not a second experiment.
        </HelpTip>
      </span>
        <input className={fieldCls('w-full')} value={value.opt_in || ''} onChange={(e) => onChange('data.opt_in', e.target.value || null)} />
      </label>
      <div className="col-span-full"><ContentPlanner preset={preset || '21m'} /></div>
      <details className="col-span-full">
        <summary className="s cursor-pointer">advanced reads — first list, repeats, stages and turns</summary>
        <div className="s text-muted-foreground mt-1">The base has no first list, no stages and no taught turns. These are fitout controls; no 300k base voyage is queued for them.</div>
      </details>
    </div>
  );
}
