// Canonical ship and model-class address helpers shared by view renderers.

import { sizeName } from '../lib/format';

export const slugOf = (r: { name: string }): string =>
  r.name.toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '-');

export const modelHash = (r: { name: string; preset?: string; shown?: unknown }, _mt = 'overview', _sub: string | null = null): string => {
  const size = (typeof r.shown === 'string' && r.shown) || sizeName(r.preset) || slugOf(r);
  return size === '100m' || size === 'ned-kelly' ? '/models/ned-kelly' : '/models';
};

export const shipHash = (_key: string, _sailing: string | null = null, _st = 'betting'): string =>
  '/models/ned-kelly';
