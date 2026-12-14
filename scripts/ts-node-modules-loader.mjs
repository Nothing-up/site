/**
 * Minimal Node 22 ESM loader hook enabling built-in TypeScript type stripping for internal
 * `@nothingup/*` packages inside `node_modules/` when running `node --test`.
 * Eliminates any need to commit compiled `dist/*.js` files in `@nothingup/games` or `@nothingup/web-core`.
 */
import { register } from 'node:module';

const hookSource = `
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';

export async function load(url, context, nextLoad) {
  if (url.startsWith('file:') && url.includes('/@nothingup') && (url.endsWith('.ts') || url.endsWith('.tsx'))) {
    const raw = readFileSync(fileURLToPath(url), 'utf8');
    const source = stripTypeScriptTypes(raw, { mode: 'strip', sourceUrl: url });
    return { format: 'module', shortCircuit: true, source };
  }
  return nextLoad(url, context);
}
`;

register('data:text/javascript,' + encodeURIComponent(hookSource));
