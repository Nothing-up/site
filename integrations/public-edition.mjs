// Post-build step for the public site: strips authoring HTML comments (keeping Astro/React hydration markers)
// and generates robots.txt and sitemap.xml for the built routes.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

/** The address a built page answers: `book/index.html` is /book, `404.html` is /404. */
const routeOf = (root, file) => {
  const rel = relative(root, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  return '/' + rel.replace(/\/index\.html$/, '').replace(/\.html$/, '');
};

/** Drop prose authoring comments while keeping Astro/React hydration markers. */
export const stripComments = (html) =>
  html.replace(/<!--([\s\S]*?)-->/g, (all, body) => (
    /^\s*(?:astro:|\[if\b|\$|\/\$|&|\/&)/.test(body) || !/[A-Za-z]{2,}[\s,.:;'’-]+[A-Za-z]{2,}/.test(body) ? all : ''
  ));

/** Write robots.txt and sitemap.xml for the built pages. */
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

export default function publicEdition() {
  let site = '';
  return {
    name: 'nothingup-public-site',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site ? String(config.site) : '';
      },
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const html = walk(root).filter((f) => f.endsWith('.html'));
        let saved = 0;
        for (const f of html) {
          const before = readFileSync(f, 'utf8');
          const after = stripComments(before);
          if (after.length !== before.length) {
            saved += before.length - after.length;
            writeFileSync(f, after);
          }
        }
        logger.info(`public site: authoring comments removed (${Math.round(saved / 1024)} kB)`);
        const crawl = writeCrawlFiles(root, html.map((f) => routeOf(root, f)), site);
        logger.info(`public site: robots.txt${crawl.sitemap ? ` and sitemap of ${crawl.pages} pages for ${site}` : ' (no site set, so no sitemap)'}`);
      },
    },
  };
}
