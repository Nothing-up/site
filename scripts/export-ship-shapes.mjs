// The Factory's per-class numbers, exported from the frontend's own literals (2 December).
//
// `composeShipSpec` used to switch on the class id for its stage contexts, eval cadence, cards, learning rate and
// execution profile. Those numbers now live in each class's `shape`, and this writes them to a file the registry
// seeds from, so the backend and the page can read one source instead of two copies.
//
//   node --experimental-strip-types scripts/export-ship-shapes.mjs
//
// The output is committed; `scripts/check-ship-shapes.mjs` fails if it drifts from the literals.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SHIP_CLASSES } from '../src/lib/factoryGlossary.ts';

const shapes = Object.fromEntries(SHIP_CLASSES.map((cls) => [cls.shape.shipSlug, cls.shape]));
const dest = resolve(process.cwd(), '../backend/thorp/viable/ship_shapes.json');
writeFileSync(dest, JSON.stringify(shapes, null, 2) + '\n', 'utf8');
console.log(`wrote ${dest} (${Object.keys(shapes).length} classes)`);
