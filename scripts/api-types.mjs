// Generate the frontend's API types from the engine's FastAPI OpenAPI schema:
//
//   pnpm run api-types
//
// Extracts the OpenAPI JSON directly from `nothingup.factory.server.create_app()` in `../engine`
// (no running server needed), then runs `openapi-typescript` from a neutral temp dir with TypeScript 5
// so it does not collide with this workspace's TypeScript 7 compiler.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const defaultEngineDir = existsSync(join(here, '..', 'nothingup-engine'))
  ? join(here, '..', 'nothingup-engine')
  : join(here, '..', 'engine');
const engineDir = resolve(process.env.ENGINE_DIR || defaultEngineDir);
const schema = join(here, '.api-schema.json');
const out = join(here, 'src', 'types', 'api.gen.ts');
const npmCache = join(here, '.npm-cache');

const run = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, npm_config_cache: npmCache } });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const venvPy = join(engineDir, '.venv', 'bin', 'python');
const py = existsSync(venvPy) ? venvPy : 'python3';
const dumpCode = [
  'import json, pathlib, sys',
  'from nothingup.factory.server import create_app',
  'pathlib.Path(sys.argv[1]).write_text(json.dumps(create_app().openapi(), indent=2) + "\\n", encoding="utf-8")',
].join('; ');

mkdirSync(npmCache, { recursive: true });
run(py, ['-c', dumpCode, schema], engineDir);

const scratch = mkdtempSync(join(tmpdir(), 'nothingup-openapi-'));
try {
  run('npx', ['--yes', 'openapi-typescript@7.13.0', schema, '-o', out], scratch);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
console.log(`wrote ${out}`);
