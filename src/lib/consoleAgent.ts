// The page's agent bridge (ui-sdk createAgent, 2 December). A model the console is connected to can read the ui-sdk
// controls on the page by name (the console's own settings first: model, thinking, tools, budget, the sampler) and
// change them through their own change callbacks, as a person would, instead of reading text and guessing at clicks.
//
// Three tools, offered beside the server's: page.snapshot and page.query read, page.act changes. A step on a control
// marked data-agent-confirm (auto-approving acting tools, the confirm question's agreeing button) waits for the person,
// asked through the site's one confirm question (lib/ask.ts). A browser with WebMCP gets the same three tools.
import { agentTools, createAgent, registerTools } from '@ui-sdk/react/agent';
import type { ToolSchema } from './providers';
import { ask } from './ask';

type Bridge = ReturnType<typeof createAgent>;
let bridge: Bridge | null = null;

/** The one bridge for this page, created on first use in the browser. */
export function pageAgent(): Bridge | null {
  if (typeof window === 'undefined') return null;
  if (!bridge) {
    bridge = createAgent({
      allow: (step, { signal }) => {
        if (!step.confirm) return true;
        // a stopped answer (or the bridge's own five-minute wait) takes the question down with it
        signal.addEventListener('abort', () => ask.controller.close(), { once: true });
        return ask({ title: 'Let the model do this?', body: step.confirm, ok: 'Allow it', cancel: 'Refuse' });
      },
    });
    // the bridge's own allow already asks the person, so WebMCP's answers yes to the rest (ui-sdk: ask in one place)
    registerTools(bridge, { allow: () => true });
  }
  return bridge;
}

const PREFIX = 'page.';

/** The three tools, in the shape the console sends to a model. */
export const PAGE_TOOLS: ToolSchema[] = agentTools.map((t) => ({
  type: 'function',
  function: { name: `${PREFIX}${t.name}`, description: t.description, parameters: t.inputSchema as Record<string, unknown> },
}));

/** Reading is read_only; a change runs through the bridge's own allow, so it needs no second approval. */
export const PAGE_TIERS: Record<string, string> = Object.fromEntries(PAGE_TOOLS.map((t) => [t.function.name, 'read_only']));

export const isPageTool = (name: string): boolean => name.startsWith(PREFIX);

/** Runs one of the three on this page's bridge; what comes back is page text, so the model treats it as data. */
export async function runPageTool(name: string, args: unknown, signal?: AbortSignal): Promise<{ result: Record<string, unknown> }> {
  const agent = pageAgent();
  if (!agent) return { result: { error: 'no page to act on' } };
  const tool = name.slice(PREFIX.length);
  const input = (args && typeof args === 'object' ? args : {}) as Record<string, unknown>;
  try {
    if (tool === 'snapshot') return { result: { components: agent.snapshot() } };
    if (tool === 'query') return { result: { found: await agent.query(input as Parameters<Bridge['query']>[0]) } };
    if (tool === 'act') {
      // act takes its steps and nothing else; the answer's stop button aborts a step still waiting on the person
      const steps = (input.steps ?? []) as Parameters<Bridge['act']>[0]['steps'];
      const out = await agent.act({ steps }, { signal });
      return { result: out as unknown as Record<string, unknown> };
    }
    return { result: { error: `no page tool named ${name}` } };
  } catch (e) {
    return { result: { error: e instanceof Error ? e.message : String(e) } };
  }
}
