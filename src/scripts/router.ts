// Canonical ship and model-class address helpers shared by view renderers.

import { sizeName } from '../lib/format';

export const slugOf = (r: { name: string }): string =>
  r.name.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '-');

export const modelHash = (r: { name: string; preset?: string; shown?: unknown }, mt = 'overview', sub: string | null = null): string =>
  `/ships/${(typeof r.shown === 'string' && r.shown) || sizeName(r.preset) || slugOf(r)}${mt === 'overview' && !sub ? '' : '/' + mt}${mt === 'waypoints' && sub && sub !== 'expected' ? '/' + sub : ''}${mt === 'scoring' && sub && sub !== 'maths' ? '/' + sub : ''}${mt === 'overview' && sub ? '/' + sub : ''}`;

export const shipHash = (key: string, sailing: string | null = null, st = 'betting'): string =>
  `/ships/${key}${sailing ? '/' + encodeURIComponent(sailing) : ''}${st === 'betting' ? '' : '/' + st}`;
