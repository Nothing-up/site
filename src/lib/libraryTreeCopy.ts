// The Library's tree as the build saw it (23 December 2026, the Library audit's finding 5): the front page and the wing
// pages carry their words and counts in the HTML, so a reader without scripts, or a crawler, sees the wings and not only
// "Opening the Library". The browser still reads /api/library/tree and replaces this copy, which says its date if the live
// read fails.
//
// Read by the .astro pages only (it needs the file system). A build asks the live API and falls back to the committed
// copy, so a build never fails because the API is down; `astro dev` uses the committed copy and asks nobody.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { slimTree, type Tree, type TreeCopy } from './libraryRooms';

const API = (process.env.THORP_API || 'https://thorp-dash.wittyflower-2ced4800.australiasoutheast.azurecontainerapps.io').replace(/\/+$/, '');

const committed = (): TreeCopy =>
  JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'library', 'tree-counts.json'), 'utf8')) as TreeCopy;

async function read(): Promise<TreeCopy> {
  if (!import.meta.env.PROD) return committed();
  try {
    const res = await fetch(`${API}/api/library/tree`, { signal: AbortSignal.timeout(10_000), headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return { as_of: new Date().toISOString(), tree: slimTree((await res.json()) as Tree) };
  } catch (e) {
    const copy = committed();
    console.warn(`library tree: the live read failed (${e instanceof Error ? e.message : e}); using the copy of ${copy.as_of}`);
    return copy;
  }
}

let once: Promise<TreeCopy> | null = null;
/** one read for the whole build, shared by every page that draws the tree */
export const libraryTreeCopy = (): Promise<TreeCopy> => (once ??= read());
