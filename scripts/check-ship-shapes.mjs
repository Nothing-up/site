// Fail when `backend/thorp/viable/ship_shapes.json` has drifted from the frontend literals (2 December).
// Run: node --experimental-strip-types scripts/check-ship-shapes.mjs
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SHIP_CLASSES } from '../src/lib/factoryGlossary.ts';

const dest = resolve(process.cwd(), '../backend/thorp/viable/ship_shapes.json');
const onDisk = JSON.parse(readFileSync(dest, 'utf8'));
const fromLiterals = Object.fromEntries(SHIP_CLASSES.map((cls) => [cls.shape.shipSlug, cls.shape]));

const a = JSON.stringify(onDisk, null, 2);
const b = JSON.stringify(fromLiterals, null, 2);
if (a !== b) {
  console.error('ship_shapes.json has drifted from factoryGlossary.ts — run: node --experimental-strip-types scripts/export-ship-shapes.mjs');
  process.exit(1);
}
console.log(`ship shapes in sync (${Object.keys(onDisk).length} classes)`);
