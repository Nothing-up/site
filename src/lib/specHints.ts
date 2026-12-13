// What the fleet's own specs actually say (20 November), read at build time for the Factory: for each setting,
// the values ships/specs/*.yaml and *.json use most, and the settings they use that the schema leaves open
// (`optim.betas`, `eval.every_steps`, `checkpoint.every_steps`...). The Factory offers them as suggestions and as
// extra parts. Node only: imported from an .astro page's frontmatter, never from an island.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { type HintKind, flattenJson, flattenYaml, kindOf } from './specYaml';

export interface SpecHints {
  /** how many specs were read */
  specs: number;
  /** `section.key` (or a top-level `key`) → its most used values, commonest first */
  values: Record<string, string[]>;
  /** `section.key` → the kind of value the specs give it, for the settings the schema does not name */
  kinds: Record<string, HintKind>;
}

/** A spec is a run when it has a name and a model or data section (console.json and the lists are not runs). */
export const isRun = (flat: Record<string, unknown>): boolean =>
  'name' in flat && Object.keys(flat).some((k) => k.startsWith('model.') || k.startsWith('data.'));

/** Every run spec under `dir` and its sub-folders, newest first, each read to its two levels. */
export function readSpecs(dir: string): { file: string; at: number; flat: Record<string, unknown>; skipped: string[] }[] {
  const out: { file: string; at: number; flat: Record<string, unknown>; skipped: string[] }[] = [];
  const walk = (at: string, rel: string): void => {
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      const full = resolve(at, entry.name);
      const name = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) { walk(full, name); continue; }
      if (!/\.(ya?ml|json)$/.test(entry.name)) continue;
      try {
        const text = readFileSync(full, 'utf8');
        const skipped: string[] = [];
        const flat = entry.name.endsWith('.json') ? flattenJson(JSON.parse(text)) : flattenYaml(text, skipped);
        if (isRun(flat)) out.push({ file: name, at: statSync(full).mtimeMs, flat, skipped });
      } catch { /* not a spec this reader can read */ }
    }
  };
  if (existsSync(dir)) walk(dir, '');
  return out.sort((a, b) => b.at - a.at);
}

/** The hints from every spec under `dir` (the repository's ships/specs by default). */
export function readSpecHints(dir = resolve(process.cwd(), '../ships/specs')): SpecHints {
  const counts: Record<string, Map<string, number>> = {};
  const kinds: Record<string, HintKind> = {};
  let specs = 0;
  if (!existsSync(dir)) return { specs, values: {}, kinds };
  for (const { flat } of readSpecs(dir)) {
    specs += 1;
    for (const [path, v] of Object.entries(flat)) {
      const kind = kindOf(v);
      if (!kind) continue;
      // a setting seen as both a whole number and a fraction is a number
      kinds[path] = kinds[path] === 'integer' && kind === 'number' ? 'number' : kinds[path] ?? kind;
      const shown = Array.isArray(v) ? v.join('\n') : String(v);
      if (shown.length > 140) continue;
      (counts[path] ??= new Map()).set(shown, (counts[path].get(shown) || 0) + 1);
    }
  }
  const values: Record<string, string[]> = {};
  for (const [path, m] of Object.entries(counts)) values[path] = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([v]) => v);
  return { specs, values, kinds };
}
