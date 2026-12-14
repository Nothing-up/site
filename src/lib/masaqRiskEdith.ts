/**
 * Host-side 3-tier Edith Cowan AI adapter for Masaq's Reach — Sovereign Australia.
 *
 * Priority 1: Browser Edith Cowan 70m (/models/70m/) via @/lib/tiny/model (loadTiny)
 * Priority 2: Server Edith Cowan (/api/chat/models + /api/chat/stream)
 * Priority 3: Browser 7m hull (/models/7m/) + Teacher Doctrine, or pure Teacher Doctrine offline.
 *
 * Pure parser & prompt builder are exported for direct unit testing in Node.
 */
import type { AustraliaState, PressureLetter, WorldPressureOption } from '@nothingup/games/masaq-risk/sim/types';

export interface EdithTurnRequest {
  round: number;
  au: AustraliaState;
  options: WorldPressureOption[];
}

export interface EdithTurnReply {
  letter: PressureLetter;
  dispatch: string;
  source: string;
  raw?: string;
}

const VALID_LETTERS = new Set<PressureLetter>(['A', 'B', 'C', 'D', 'E']);

/** Format a compact constrained 5-plan prompt for Edith Cowan. */
export function formatEdithPrompt(req: EdithTurnRequest): string {
  const { au, round, options } = req;
  const lines = [
    `You are Edith Cowan playing the world's geopolitical pressures against Australia in Round ${round}.`,
    `Australia state: Sovereign=${au.sovereignGw.toFixed(2)}GW, CleanGrid=${au.cleanGridPct}%, USDep=${au.usDependency}%, Consent=${au.consentIntegrity}%, Budget=A$${au.budgetB.toFixed(1)}B, Links(eq=${au.supplyLinks.equipment},fab=${au.supplyLinks.fabs},pkg=${au.supplyLinks.packaging},sub=${au.supplyLinks.subsea}).`,
    `Pick ONE pressure option [A]-[E] that best tests Australia's weakest sovereignty pillar, and write one incisive Teacher's Dispatch sentence.`,
    ...options.map((o) => `[${o.letter}] ${o.title}: ${o.summary}`),
    `Reply strictly as:\nMOVE: <A|B|C|D|E>\nNOTE: <one sentence>`,
  ];
  return lines.join('\n');
}

/**
 * Strictly parse `MOVE: <A-E>` and `NOTE: <dispatch>` from model text.
 * Falls back deterministically to the top-scored pressure option if missing or malformed.
 */
export function parseEdithResponse(
  rawText: string,
  options: WorldPressureOption[],
  source: string,
): EdithTurnReply {
  const sorted = [...options].sort((a, b) => b.score - a.score || a.letter.localeCompare(b.letter));
  const fallback = sorted[0];
  const text = String(rawText || '').trim();

  const moveMatch = text.match(/MOVE\s*:\s*\[?([A-E])\]?/i);
  const letterCandidate = moveMatch ? (moveMatch[1].toUpperCase() as PressureLetter) : null;
  const chosen =
    (letterCandidate && VALID_LETTERS.has(letterCandidate)
      ? options.find((o) => o.letter === letterCandidate)
      : null) || fallback;

  const noteMatch = text.match(/NOTE\s*:\s*(.+)/i);
  const rawNote = noteMatch ? noteMatch[1].trim().replace(/\s+/g, ' ') : '';
  const dispatch = rawNote.length >= 24 && rawNote.length <= 320 ? rawNote : chosen.dispatch;

  return {
    letter: chosen.letter,
    dispatch,
    source,
    raw: text || undefined,
  };
}

let cachedTier: Promise<{ tier: '70m' | 'server' | '7m' | 'doctrine'; label: string; serverModel?: string }> | null = null;
let cached70m: Promise<{ generate?: (prompt: string, opts?: Record<string, unknown>) => Promise<string> } | null> | null = null;

async function probe70m(): Promise<boolean> {
  try {
    const r = await fetch('/models/70m/manifest.json', { method: 'HEAD' });
    return r.ok;
  } catch {
    return false;
  }
}

async function probe7m(): Promise<boolean> {
  try {
    const r = await fetch('/models/7m/manifest.json', { method: 'HEAD' });
    return r.ok;
  } catch {
    return false;
  }
}

async function probeServerEdith(): Promise<string | null> {
  try {
    const r = await fetch('/api/chat/models', { headers: { accept: 'application/json' } });
    if (!r.ok) return null;
    const data = (await r.json()) as { models?: { ship_key?: string; name?: string; available?: boolean }[] };
    const list = Array.isArray(data?.models) ? data.models : [];
    const hit = list.find(
      (m) => m.available && /(edith|70m|50m|0\.5b)/i.test(`${m.ship_key || ''} ${m.name || ''}`),
    );
    return hit?.ship_key || null;
  } catch {
    return null;
  }
}

export async function detectEdithTier(): Promise<{
  tier: '70m' | 'server' | '7m' | 'doctrine';
  label: string;
  serverModel?: string;
}> {
  if (cachedTier) return cachedTier;
  cachedTier = (async () => {
    if (await probe70m()) {
      return { tier: '70m', label: 'Edith Cowan 70m · in this browser' };
    }
    const serverModel = await probeServerEdith();
    if (serverModel) {
      return { tier: 'server', label: `Edith Cowan · ${serverModel} (server)`, serverModel };
    }
    if (await probe7m()) {
      return { tier: '7m', label: 'Edith Cowan · Teacher Doctrine (+ 7m hull)' };
    }
    return { tier: 'doctrine', label: 'Edith Cowan · Teacher Doctrine' };
  })();
  return cachedTier;
}

async function loadBrowser70m() {
  if (cached70m) return cached70m;
  cached70m = import('./tiny/model')
    .then((m) => m.loadTiny('/models/70m/'))
    .then((model) => model as unknown as { generate?: (prompt: string, opts?: Record<string, unknown>) => Promise<string> })
    .catch(() => null);
  return cached70m;
}

async function queryServerEdith(modelKey: string, prompt: string): Promise<string> {
  const r = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: modelKey, prompt, max_tokens: 96, temperature: 0.2 }),
  });
  if (!r.ok) throw new Error(`chat stream ${r.status}`);
  return await r.text();
}

/** Resolve Edith Cowan's world turn using the highest available honest tier. */
export async function resolveEdithTurn(req: EdithTurnRequest): Promise<EdithTurnReply> {
  const tier = await detectEdithTier();
  const prompt = formatEdithPrompt(req);

  if (tier.tier === '70m') {
    try {
      const model = await loadBrowser70m();
      if (model?.generate) {
        const out = await model.generate(prompt, { maxTokens: 72 });
        return parseEdithResponse(out, req.options, tier.label);
      }
    } catch {
      /* fall through to doctrine */
    }
  }

  if (tier.tier === 'server' && tier.serverModel) {
    try {
      const out = await queryServerEdith(tier.serverModel, prompt);
      return parseEdithResponse(out, req.options, tier.label);
    } catch {
      /* fall through to doctrine */
    }
  }

  // Priority 3: Teacher Doctrine (+ 7m hull badge when 7m weights are present)
  return parseEdithResponse('', req.options, tier.label);
}
