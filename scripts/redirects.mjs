// Single source of truth: parses public/_redirects directly for Astro dev middleware and tests.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REDIRECTS_PATH = import.meta.url.startsWith('file:')
  ? resolve(dirname(fileURLToPath(import.meta.url)), '../public/_redirects')
  : resolve(process.cwd(), 'public/_redirects');

function normalizePath(rawPath) {
  return rawPath.replace(/\/+$/, '') || '/';
}

/**
 * Parse a Netlify `_redirects` file into ordered redirect rules (301/302 only).
 * Ignores blank lines, comments, and 200 rewrites/API proxies.
 */
export function parseRedirects(content) {
  const rules = [];
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 2) continue;
    const [from, to, rawStatus] = parts;
    const status = rawStatus ? Number.parseInt(rawStatus.replace(/!$/, ''), 10) : 301;
    if (status !== 301 && status !== 302) continue;
    if (from.endsWith('/*')) {
      rules.push({ kind: 'prefix', prefix: from.slice(0, -2), to, status });
    } else {
      rules.push({ kind: 'exact', from: normalizePath(from), to, status });
    }
  }
  return rules;
}

export const REDIRECT_RULES = parseRedirects(readFileSync(REDIRECTS_PATH, 'utf8'));

export function resolveRedirectEntry(rawPath, rules = REDIRECT_RULES) {
  const p = normalizePath(rawPath);
  for (const rule of rules) {
    if (rule.kind === 'exact') {
      if (p === rule.from) return { target: rule.to, status: rule.status };
    } else if (p.startsWith(rule.prefix + '/')) {
      const splat = p.slice(rule.prefix.length + 1);
      const target = rule.to.includes(':splat') ? rule.to.replace(':splat', splat) : rule.to;
      return { target, status: rule.status };
    }
  }
  return null;
}

export function resolveRedirect(rawPath, rules = REDIRECT_RULES) {
  return resolveRedirectEntry(rawPath, rules)?.target ?? null;
}

export function formatRedirectLocation(target, queryString) {
  if (!queryString) return target;
  const qs = queryString.startsWith('?') ? queryString.slice(1) : queryString;
  if (!qs) return target;
  return `${target}${target.includes('?') ? '&' : '?'}${qs}`;
}

export function retiredRedirectPlugin() {
  return {
    name: 'retired-orbital-redirects',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
        const qIndex = req.url.indexOf('?');
        const rawPath = qIndex === -1 ? req.url : req.url.slice(0, qIndex);
        const qs = qIndex === -1 ? '' : req.url.slice(qIndex + 1);
        const entry = resolveRedirectEntry(rawPath);
        if (entry) {
          res.statusCode = entry.status;
          res.setHeader('Location', formatRedirectLocation(entry.target, qs));
          res.end();
          return;
        }
        next();
      });
    },
  };
}
