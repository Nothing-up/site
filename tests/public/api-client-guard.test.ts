// Guard test for unified API client usage (Phase 4A):
//   1. Ensures zero raw `fetch('/api/factory/...')` (or template literal) calls remain in
//      `@nothingup/factory-ui` islands or `TeachingJobs.tsx`.
//   2. Verifies `multipartPost` rewrites URLs via `publicUrl()`, attaches `desktopAuthHeaders()`,
//      leaves `content-type` unset so the browser sets the multipart boundary, and normalizes
//      non-2xx JSON errors into `ApiError`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError, multipartPost } from '@nothingup/web-core/lib/api';

const here = dirname(fileURLToPath(import.meta.url));
const localFactoryUiRoot = resolve(here, '../../../nothingup-factory/packages/factory-ui/src');
const installedFactoryUiRoot = resolve(here, '../../node_modules/@nothingup/factory-ui/src');
const factoryUiRoot =
  process.env.CI !== 'true' && existsSync(localFactoryUiRoot) ? localFactoryUiRoot : installedFactoryUiRoot;

function walkFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(p));
    else if (/\.(ts|tsx)$/.test(ent.name)) out.push(p);
  }
  return out;
}

test('zero raw fetch(/api/factory/...) calls remain in factory-ui islands and TeachingJobs', () => {
  const islandsDir = join(factoryUiRoot, 'components/islands');
  const teachingJobs = join(factoryUiRoot, 'components/TeachingJobs.tsx');
  const files = [...walkFiles(islandsDir), ...(existsSync(teachingJobs) ? [teachingJobs] : [])];
  assert.ok(files.length > 0, `expected factory-ui files under ${islandsDir}`);

  const offenders: string[] = [];
  const pattern = /\bfetch\s*\(\s*['"`]\/api\/factory\//g;
  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    const hits = content.match(pattern);
    if (hits) offenders.push(`${file} (${hits.length} hit${hits.length === 1 ? '' : 's'})`);
  }
  assert.deepEqual(offenders, [], `Found raw fetch('/api/factory/...') calls: ${offenders.join(', ')}`);
});

test('multipartPost attaches desktopAuthHeaders, rewrites via publicUrl, and preserves multipart boundary', async () => {
  const prevFetch = globalThis.fetch;
  const prevWindow = (globalThis as { window?: unknown }).window;
  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;

  (globalThis as { window?: unknown }).window = {
    __NOTHINGUP_DESKTOP__: { apiBase: 'http://127.0.0.1:18787/', token: 'desktop-secret-token' },
    dispatchEvent: () => true,
  };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(JSON.stringify({ ok: true, uploaded: 1 }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const fd = new FormData();
    fd.append('name', 'sample.txt');
    const result = await multipartPost<{ ok: boolean; uploaded: number }>('/api/factory/pipelines/upload', fd, {
      headers: { 'Content-Type': 'application/json', 'X-Custom': '1' },
    });
    assert.deepEqual(result, { ok: true, uploaded: 1 });
    assert.equal(capturedUrl, 'http://127.0.0.1:18787/api/factory/pipelines/upload');
    const headers = (capturedInit?.headers ?? {}) as Record<string, string>;
    assert.equal(headers['X-NothingUp-Token'], 'desktop-secret-token');
    assert.equal(headers['X-Custom'], '1');
    assert.equal(
      Object.keys(headers).some((k) => k.toLowerCase() === 'content-type'),
      false,
      'multipartPost must not force content-type header',
    );
    assert.equal(capturedInit?.method, 'POST');
    assert.equal(capturedInit?.body, fd);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('multipartPost normalizes non-2xx JSON responses into ApiError', async () => {
  const prevFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ ok: false, error: 'file too large', code: 'TOO_LARGE' }), {
      status: 413,
      statusText: 'Payload Too Large',
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;

  try {
    const fd = new FormData();
    await assert.rejects(
      () => multipartPost('/api/factory/pipelines/upload', fd),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, 413);
        assert.equal(err.message, 'file too large');
        assert.deepEqual(err.data, { ok: false, error: 'file too large', code: 'TOO_LARGE' });
        return true;
      },
    );
  } finally {
    globalThis.fetch = prevFetch;
  }
});
