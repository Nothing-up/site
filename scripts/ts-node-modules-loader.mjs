/**
 * Minimal Node 22 ESM loader hook enabling built-in TypeScript type stripping for internal
 * `@nothingup/*` packages inside `node_modules/` (or the sibling local `nothingup-factory`
 * checkout when `CI !== 'true'`) when running `node --test`.
 * Eliminates any need to commit compiled `dist/*.js` files in `@nothingup/games` or `@nothingup/web-core`.
 */
import { existsSync } from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';

const localWebCoreDir = fileURLToPath(new URL('../../nothingup-factory/packages/web-core', import.meta.url));
const useLocalWebCore = process.env.CI !== 'true' && process.env.PUBLIC_EDITION !== '1' && existsSync(localWebCoreDir);

const hookSource = `
import { existsSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LOCAL_WEB_CORE = ${JSON.stringify(useLocalWebCore ? localWebCoreDir : '')};

function probeTs(base) {
  for (const cand of [base, base + '.ts', base + '.tsx', join(base, 'index.ts')]) {
    if (existsSync(cand)) return pathToFileURL(cand).href;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (LOCAL_WEB_CORE && specifier === '@nothingup/web-core') {
    const hit = probeTs(join(LOCAL_WEB_CORE, 'index.ts'));
    if (hit) return { url: hit, shortCircuit: true };
  }
  if (LOCAL_WEB_CORE && specifier.startsWith('@nothingup/web-core/')) {
    const sub = specifier.slice('@nothingup/web-core/'.length);
    const hit = probeTs(join(LOCAL_WEB_CORE, 'src', sub));
    if (hit) return { url: hit, shortCircuit: true };
  }
  if (context.parentURL && (context.parentURL.includes('/@nothingup') || context.parentURL.includes('/packages/web-core/')) && (specifier.startsWith('./') || specifier.startsWith('../')) && !/\\.[a-z]+$/i.test(specifier)) {
    const target = fileURLToPath(new URL(specifier, context.parentURL));
    const hit = probeTs(target);
    if (hit) return { url: hit, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (
    url.startsWith('file:') &&
    (url.includes('/@nothingup') || url.includes('/packages/web-core/')) &&
    (url.endsWith('.ts') || url.endsWith('.tsx'))
  ) {
    const raw = readFileSync(fileURLToPath(url), 'utf8');
    const source = stripTypeScriptTypes(raw, { mode: 'strip', sourceUrl: url });
    return { format: 'module', shortCircuit: true, source };
  }
  return nextLoad(url, context);
}
`;

register('data:text/javascript,' + encodeURIComponent(hookSource));
