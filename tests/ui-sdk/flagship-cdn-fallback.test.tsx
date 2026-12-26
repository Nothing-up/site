import { afterEach, describe, expect, it, vi } from 'vitest';
import { cachedFetchWithFallback, resolveFlagshipAssetUrls } from '@/lib/flagship/bundle';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('flagship zero-egress CDN offloading with same-origin fallback', () => {
  it('returns only same-origin URL when no CDN override is configured', () => {
    expect(resolveFlagshipAssetUrls('/models/100m/', 'weights.bin', '')).toEqual([
      '/models/100m/weights.bin',
    ]);
  });

  it('prefers external CDN/HF URL first and keeps same-origin fallback second', () => {
    expect(
      resolveFlagshipAssetUrls(
        '/models/100m/',
        'weights.bin',
        'https://huggingface.co/nothing-up/ned-kelly-100m/resolve/main/webgpu-q4',
      ),
    ).toEqual([
      'https://huggingface.co/nothing-up/ned-kelly-100m/resolve/main/webgpu-q4/weights.bin',
      '/models/100m/weights.bin',
    ]);
  });

  it('falls back cleanly to same-origin when the CDN returns 404 (e.g. before embargo lift)', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('https://huggingface.co/')) {
        return new Response('Not Found', { status: 404 });
      }
      return new Response('ok-weights', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const res = await cachedFetchWithFallback([
      'https://huggingface.co/nothing-up/ned-kelly-100m/resolve/main/webgpu-q4/weights.bin',
      '/models/100m/weights.bin',
    ]);
    expect(await res.text()).toBe('ok-weights');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});
