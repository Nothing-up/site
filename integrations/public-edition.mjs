// The public edition's build step (13 November; the list of what it leaves out is src/lib/edition.ts).
//
// Astro builds every file under src/pages and has no switch to skip one, and a page cannot opt out of a
// static build (prerender = false needs a server adapter). So the public build renders the site, then this
// step removes, before the output is final:
//   1. every page whose address is private (Demiton and everything behind it, the settings),
//   2. every script or stylesheet no remaining page can reach, so the private islands' code does not ship,
// and it lists any link a remaining page still renders into a private address. In dev
// (PUBLIC_EDITION=1 pnpm dev) the same addresses answer 404, so the public site can be walked before a build.
// It does nothing at all in the private build.
import { readdirSync, readFileSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPrivatePath } from '../src/lib/edition.ts';

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

/** The address a built page answers: `ships/300k/index.html` is /ships/300k, `404.html` is /404. */
const routeOf = (root, file) => {
  const rel = relative(root, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  return '/' + rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
};

const removeEmptyDirs = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) removeEmptyDirs(p);
  }
  if (!readdirSync(dir).length) rmdirSync(dir);
};

/** Remove the scripts and stylesheets no remaining page reaches: from each page, follow every file name its HTML
 *  names, then every file name those scripts name (static imports, dynamic imports and Vite's preload lists all
 *  spell the file name out), and drop the rest. A name is only ever over-matched, never missed, so a file a
 *  page needs is never removed. */
function pruneUnreachable(root, pages) {
  const code = walk(root).filter((f) => /\.(m?js|css)$/.test(f));
  const byName = new Map(code.map((f) => [f.slice(f.lastIndexOf(sep) + 1), f]));
  const token = /[\w.~-]+\.(?:m?js|css)\b/g;
  const reached = new Set();
  const queue = [];
  const visit = (text) => {
    for (const name of text.match(token) || []) {
      const f = byName.get(name);
      if (f && !reached.has(f)) {
        reached.add(f);
        queue.push(f);
      }
    }
  };
  for (const page of pages) visit(readFileSync(page, 'utf8'));
  while (queue.length) visit(readFileSync(queue.pop(), 'utf8'));
  const gone = code.filter((f) => !reached.has(f));
  for (const f of gone) rmSync(f);
  return gone.length;
}

/** A built page without its authoring comments (27 November, the public-launch audit's fix 4). Astro keeps every
 *  `<!-- -->` an .astro file writes, so each public page carried the source's notes, decisions and quotes. A comment is
 *  dropped when it reads as prose (two words in a row); the markers hydration needs are kept: Astro's `<!--astro:end-->`
 *  and `<!--[if astro]>…`, React's `<!-- -->`, `<!--$-->`, `<!--/$-->` and their kin. */
export const stripComments = (html) =>
  html.replace(/<!--([\s\S]*?)-->/g, (all, body) => (
    /^\s*(?:astro:|\[if\b|\$|\/\$|&|\/&)/.test(body) || !/[A-Za-z]{2,}[\s,.:;'’-]+[A-Za-z]{2,}/.test(body) ? all : ''
  ));

/** robots.txt and sitemap.xml for the pages the public build keeps (27 November, the public-launch audit's fix 5). */
export function writeCrawlFiles(root, routes, site) {
  const base = String(site || '').replace(/\/+$/, '');
  const pages = routes.filter((r) => r !== '/404').sort();
  const robots = ['User-agent: *', 'Allow: /', 'Disallow: /api/', ...(base ? [`Sitemap: ${base}/sitemap.xml`] : []), ''].join('\n');
  writeFileSync(join(root, 'robots.txt'), robots);
  if (!base) return { pages: pages.length, sitemap: false };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages.map((r) => `  <url><loc>${esc(base + (r === '/' ? '/' : r + '/'))}</loc></url>`), '</urlset>', ''].join('\n');
  writeFileSync(join(root, 'sitemap.xml'), xml);
  return { pages: pages.length, sitemap: true };
}

export default function publicEdition({ enabled }) {
  let site = '';
  return {
    name: 'thorp-public-edition',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site ? String(config.site) : '';
      },
      'astro:server:setup': ({ server, logger }) => {
        if (!enabled) return;
        logger.info('public edition: Demiton and the settings answer 404');
        server.middlewares.use((req, res, next) => {
          const path = (req.url || '/').split('?')[0];
          if ((req.method === 'GET' || req.method === 'HEAD') && isPrivatePath(path)) {
            res.statusCode = 404;
            res.setHeader('content-type', 'text/plain; charset=utf-8');
            res.end('not in the public edition');
            return;
          }
          next();
        });
      },
      'astro:build:done': ({ dir, logger }) => {
        if (!enabled) return;
        const root = fileURLToPath(dir);
        const html = walk(root).filter((f) => f.endsWith('.html'));
        const drop = html.filter((f) => isPrivatePath(routeOf(root, f)));
        for (const f of drop) rmSync(f);
        removeEmptyDirs(root);
        const kept = html.filter((f) => !drop.includes(f));
        let saved = 0;
        for (const f of kept) {
          const before = readFileSync(f, 'utf8');
          const after = stripComments(before);
          if (after.length !== before.length) {
            saved += before.length - after.length;
            writeFileSync(f, after);
          }
        }
        logger.info(`public edition: authoring comments removed from the pages (${Math.round(saved / 1024)} kB)`);
        const crawl = writeCrawlFiles(root, kept.map((f) => routeOf(root, f)), site);
        logger.info(`public edition: robots.txt${crawl.sitemap ? ` and a sitemap of ${crawl.pages} pages for ${site}` : ' (no site set, so no sitemap)'}`);
        const chunks = pruneUnreachable(root, kept);
        logger.info(`public edition: removed ${drop.length} private pages and ${chunks} unreachable scripts; ${kept.length} pages kept`);
        // a link a kept page renders into a private address would be a 404 on the public site
        const leaks = new Map();
        for (const f of kept) {
          for (const m of readFileSync(f, 'utf8').matchAll(/href="(\/[^"#?]*)/g)) {
            if (isPrivatePath(m[1])) leaks.set(m[1], routeOf(root, f));
          }
        }
        for (const [href, page] of leaks) logger.warn(`public edition: ${page} links to ${href}, which this edition leaves out`);
      },
    },
  };
}
