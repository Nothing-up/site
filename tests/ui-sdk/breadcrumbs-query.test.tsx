import { describe, expect, it } from 'vitest';
import { isMenuItemHere } from '@/components/islands/Breadcrumbs';

describe('Breadcrumbs isMenuItemHere query-string matching', () => {
  it('distinguishes query-filtered links in GIANTS_MENU from bare /giants', () => {
    expect(isMenuItemHere('/giants', '/giants')).toBe(true);
    expect(isMenuItemHere('/giants', '/giants?model=ostrom')).toBe(false);
    expect(isMenuItemHere('/giants?model=ostrom', '/giants')).toBe(false);
    expect(isMenuItemHere('/giants?model=ostrom', '/giants?model=ostrom')).toBe(true);
    expect(isMenuItemHere('/giants?model=ned-kelly', '/giants?model=ostrom')).toBe(false);
    expect(isMenuItemHere('/giants/keller-jordan', '/giants/keller-jordan')).toBe(true);
    expect(isMenuItemHere('/giants/keller-jordan', '/giants/zhenda-xie')).toBe(false);
    expect(isMenuItemHere('/giants?view=credits', '/giants')).toBe(false);
  });

  it('normalizes query parameter ordering', () => {
    expect(isMenuItemHere('/giants?a=1&b=2', '/giants?b=2&a=1')).toBe(true);
  });

  it('does not treat /models/ostrom?tab=leaderboard as active on /models/ostrom', () => {
    expect(isMenuItemHere('/models/ostrom?tab=leaderboard', '/models/ostrom')).toBe(false);
    expect(isMenuItemHere('/models/ostrom', '/models/ostrom?tab=leaderboard')).toBe(false);
    expect(isMenuItemHere('/models/ostrom?tab=leaderboard', '/models/ostrom?tab=leaderboard')).toBe(true);
  });

  it('handles hash-only menu items without blocking navigation from a different hash or bare path', () => {
    expect(isMenuItemHere('/models/ned-kelly/leaderboard#fight-card', '/models/ned-kelly/leaderboard')).toBe(false);
    expect(isMenuItemHere('/models/ned-kelly/leaderboard#fight-card', '/models/ned-kelly/leaderboard#fight-card')).toBe(true);
  });
});
