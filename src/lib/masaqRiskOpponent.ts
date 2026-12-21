/**
 * Host-side world-pressure AI adapter for Masaq's Reach — Sovereign Australia.
 *
 * Priority 1: Server Ned Kelly 100M (/api/chat/models + /api/chat/stream)
 * Priority 2: Deterministic World Doctrine offline fallback.
 */
import { desktopAuthHeaders, publicUrl } from '@/lib/api';
import type { AustraliaState, PressureLetter, WorldPressureOption } from '@nothingup/games/masaq-risk/sim/types';

export interface OpponentTurnRequest {
  round: number;
  au: AustraliaState;
  options: WorldPressureOption[];
}

export interface OpponentTurnReply {
  letter: PressureLetter;
  dispatch: string;
  source: string;
  raw?: string;
}

const VALID_LETTERS = new Set<PressureLetter>(['A', 'B', 'C', 'D', 'E']);

/** Format a compact constrained 5-plan prompt for the world-pressure opponent. */
export function formatOpponentPrompt(req: OpponentTurnRequest): string {
  const { au, round, options } = req;
  return [
    `You are playing the world's geopolitical pressures against Australia in Round ${round}.`,
    `Australia state: Sovereign=${au.sovereignGw.toFixed(2)}GW, CleanGrid=${au.cleanGridPct}%, USDep=${au.usDependency}%, Consent=${au.consentIntegrity}%, Budget=A$${au.budgetB.toFixed(1)}B, Links(eq=${au.supplyLinks.equipment},fab=${au.supplyLinks.fabs},pkg=${au.supplyLinks.packaging},sub=${au.supplyLinks.subsea}).`,
    `Pick ONE pressure option [A]-[E] that best tests Australia's weakest sovereignty pillar, and write one incisive World Dispatch sentence.`,
    ...options.map((o) => `[${o.letter}] ${o.title}: ${o.summary}`),
    `Reply strictly as:\nMOVE: <A|B|C|D|E>\nNOTE: <one sentence>`,
  ].join('\n');
}

/**
 * Strictly parse `MOVE: <A-E>` and `NOTE: <dispatch>` from model text.
 * Falls back deterministically to the top-scored pressure option if missing or malformed.
 */
export function parseOpponentResponse(
  rawText: string,
  options: WorldPressureOption[],
  source: string,
): OpponentTurnReply {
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

let cachedTier: Promise<{ tier: 'server' | 'doctrine'; label: string; serverModel?: string }> | null = null;

async function probeServerOpponent(): Promise<string | null> {
  try {
    const r = await fetch('/api/chat/models', { headers: { accept: 'application/json' } });
    if (!r.ok) return null;
    const data = (await r.json()) as { models?: { ship_key?: string; name?: string; available?: boolean }[] };
    const list = Array.isArray(data?.models) ? data.models : [];
    const hit = list.find(
      (m) => m.available && /(100m|ned\s*kelly)/i.test(`${m.ship_key || ''} ${m.name || ''}`),
    );
    return hit?.ship_key || null;
  } catch {
    return null;
  }
}

export async function detectOpponentTier(): Promise<{
  tier: 'server' | 'doctrine';
  label: string;
  serverModel?: string;
}> {
  if (cachedTier) return cachedTier;
  cachedTier = (async () => {
    const serverModel = await probeServerOpponent();
    if (serverModel) {
      return { tier: 'server', label: `Ned Kelly 100M · ${serverModel} (server)`, serverModel };
    }
    return { tier: 'doctrine', label: 'World Doctrine' };
  })();
  return cachedTier;
}

async function queryServerOpponent(modelKey: string, prompt: string): Promise<string> {
  const r = await fetch(publicUrl('/api/chat/stream'), {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...desktopAuthHeaders() },
    body: JSON.stringify({ model: modelKey, prompt, max_tokens: 96, temperature: 0.2 }),
  });
  if (!r.ok) throw new Error(`chat stream ${r.status}`);
  return await r.text();
}

/** Resolve the world-pressure turn using the highest available honest tier. */
export async function resolveOpponentTurn(req: OpponentTurnRequest): Promise<OpponentTurnReply> {
  const tier = await detectOpponentTier();
  const prompt = formatOpponentPrompt(req);

  if (tier.tier === 'server' && tier.serverModel) {
    try {
      const out = await queryServerOpponent(tier.serverModel, prompt);
      return parseOpponentResponse(out, req.options, tier.label);
    } catch {
      /* fall through to doctrine */
    }
  }

  return parseOpponentResponse('', req.options, tier.label);
}
