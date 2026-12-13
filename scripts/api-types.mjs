// Generate the frontend's API types from the dashboard's OpenAPI schema (17 November, policy `dash_api`:
// the schema is the one backend/frontend contract, and the types are generated, never hand-written).
//
//   pnpm run api-types
//
// The schema comes from the FastAPI app object (backend/scripts/dump_openapi.py), so no running server is
// needed. openapi-typescript 7.13 still builds its output with the TypeScript 5 AST API (`ts.factory`); the
// frontend compiles with TypeScript 7, which has no such API, so the generator runs through npx from a
// neutral directory with its own TypeScript 5 peer. Run from this workspace, the local binary would import
// TypeScript 7 and crash on `ts.factory`.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schema = join(here, '.api-schema.json');
const out = join(here, 'src', 'types', 'api.gen.ts');
const npmCache = join(here, '.npm-cache');

const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, npm_config_cache: npmCache } });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

mkdirSync(npmCache, { recursive: true });
run(join(here, '..', 'backend', '.venv', 'bin', 'python'), [join(here, '..', 'backend', 'scripts', 'dump_openapi.py'), schema], here);

const scratch = mkdtempSync(join(tmpdir(), 'thorp-openapi-'));
try {
  run('npx', ['--yes', 'openapi-typescript@7.13.0', schema, '-o', out], scratch);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`wrote ${out}`);
