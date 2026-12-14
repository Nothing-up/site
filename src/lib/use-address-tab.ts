// The open tab of an in-place row, kept in the address (UI.md, "Navigation": a tab is an address). The hash says which
// tab is open, so a link lands on it and Back and Forward walk the tabs. A second row inside a tab that is itself
// a hash passes `parent`, and its address is `#parent/key`. An old name still lands (`aliases`). The keys may arrive
// late (a row drawn from fetched data): the address is read again when they do.
import { useCallback, useEffect, useRef, useState } from 'react';
import { tabFromHash, tabHash } from './tabs';

export function useAddressTab<T extends string>(
  keys: readonly T[],
  fallback: T,
  opts: { parent?: string; aliases?: Record<string, T> } = {},
): [T, (key: T) => void] {
  const latest = useRef({ keys, opts });
  latest.current = { keys, opts };
  const read = useCallback((preserveCurrent = false): T | null => {
    const { keys: k, opts: o } = latest.current;
    const hash = typeof location === 'undefined' ? '' : location.hash;
    const matched = tabFromHash(hash, k, o) as T | null;
    if (matched) return matched;
    if (preserveCurrent && hash && hash !== '#') return null;
    return fallback;
  }, [fallback]);
  const [tab, setTab] = useState<T>(fallback);
  const keyList = keys.join('\n');
  useEffect(() => {
    const initial = read(false);
    if (initial) setTab(initial);
    const onAddress = (): void => {
      const next = read(true);
      if (next) setTab(next);
    };
    window.addEventListener('hashchange', onAddress);
    window.addEventListener('popstate', onAddress);
    return () => { window.removeEventListener('hashchange', onAddress); window.removeEventListener('popstate', onAddress); };
  }, [read, keyList]);
  const choose = useCallback((key: T): void => {
    setTab(key);
    const hash = tabHash(key, latest.current.opts.parent);
    if (location.hash !== hash) history.pushState(null, '', hash);
  }, []);
  return [tab, choose];
}
