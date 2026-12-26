// The context meter (moved out of the Chat island on 2 December, the UI audit's second round, so the chat console,
// on every page, no longer loads the whole Chat island for this one ring). Uses ui-sdk Tooltip so the breakdown
// renders in the top layer, flips cleanly away from viewport edges, works on tap/focus, and closes on Escape.
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip';

export interface ChatMeta {
  settings?: { temperature?: number; max_tokens?: number; thinking?: string };
  prompt_tokens?: number; answer_tokens?: number; reasoning_tokens?: number;
  cached_tokens?: number; cache_pct?: number; dropped_turns?: number;
  seconds?: number; tok_s?: number; finish?: string; rendered?: string;
}

const RING_R = 9;
const RING_C = 2 * Math.PI * RING_R;

/** How much of the model's context window this conversation has taken: a ring, the percent beside it,
 *  and the detail on hover, focus, or tap. */
export function ContextMeter({ used, context, next, turns, last }: {
  used: number; context: number | null; next: number; turns: number; last?: ChatMeta | null;
}) {
  const share = context && context > 0 ? Math.min(1, used / context) : null;
  const tone = share == null ? 'var(--line)' : share >= 0.9 ? 'var(--bad)' : share >= 0.7 ? 'var(--accent)' : 'var(--good)';
  // under 10% a whole-number percent would sit at 0 for a whole conversation, so it keeps one decimal
  const pct = share == null ? null : 100 * share;
  const shown = pct == null ? '–' : pct >= 10 ? `${Math.round(pct)}%` : `${pct.toFixed(1)}%`;
  const left = context != null ? Math.max(0, context - used) : null;
  const after = left != null ? Math.max(0, left - next) : null;
  const label = pct == null
    ? 'context used: the window is not recorded for this model'
    : `context used: ${shown}, ${used} of ${context} tokens`;
  return (
    <Tooltip toggleable delay={180}>
      <TooltipTrigger
        render={
          <span
            className="note"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'help' }}
            tabIndex={0}
            role="img"
            aria-label={label}
          />
        }
      >
        <svg width={22} height={22} viewBox="0 0 22 22" aria-hidden="true">
          <circle cx={11} cy={11} r={RING_R} fill="none" stroke="var(--line)" strokeWidth={3} />
          <circle
            cx={11} cy={11} r={RING_R} fill="none" stroke={tone} strokeWidth={3}
            strokeDasharray={`${(share ?? 0) * RING_C} ${RING_C}`}
            strokeLinecap="round"
            transform="rotate(-90 11 11)"
          />
        </svg>
        <b>{shown}</b>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className="uitip"
        style={{
          width: 300,
          padding: '10px 12px',
          borderRadius: 8,
          border: '1px solid var(--line)',
          background: 'var(--raise)',
          color: 'var(--text)',
          boxShadow: '0 8px 24px color-mix(in srgb, var(--black) 18%, transparent)',
          textAlign: 'start',
          lineHeight: 1.45,
          fontFamily: 'inherit',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <b>context</b>
          <span className="mono">{context == null ? 'not recorded' : `${context.toLocaleString()} tokens`}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span>this conversation</span>
          <span className="mono">{used.toLocaleString()} tok{pct == null ? '' : ` · ${shown}`}</span>
        </div>
        {left != null ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span>left</span>
            <span className="mono">{left.toLocaleString()} tok</span>
          </div>
        ) : null}
        {after != null ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span>left after a full answer</span>
            <span className="mono">{after.toLocaleString()} tok</span>
          </div>
        ) : null}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span>turns</span>
          <span className="mono">{turns}</span>
        </div>
        {last ? (
          <div style={{ marginTop: 6, borderTop: '1px solid var(--line)', paddingTop: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>last turn</span>
              <span className="mono">{last.prompt_tokens ?? '–'} asked → {last.answer_tokens ?? '–'} answer</span>
            </div>
            {last.reasoning_tokens ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span>of which reasoning</span>
                <span className="mono">{last.reasoning_tokens} tok</span>
              </div>
            ) : null}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>it ended</span>
              <span className={last.finish === 'length' ? 'accent' : ''}>
                {last.finish === 'length' ? 'at the length cap' : last.finish ? 'at the end of the answer' : 'not recorded'}
              </span>
            </div>
          </div>
        ) : null}
        <div style={{ marginTop: 6, color: 'var(--muted)' }}>
          measured on the latest turn (system prompt, tool schemas, conversation history, and reply) against this
          model&apos;s context window.
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
