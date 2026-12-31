import { fireEvent, render, screen, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  FIGHT_CARD_BOUTS,
  HONEST_RIVAL_NOTES,
  LAYER_ARCHITECTURE,
  MEMORY_BREAKDOWN,
  MISSION_CARDS,
  buildShareableSpaceUrl,
  formatBytesMb,
  parseSpaceUrlParams,
  resolveSpaceBundleUrl,
  shouldAutoWarm,
} from '../../space/src/lib/spaceConfig';
import { resolveFlagshipAssetUrls } from '@/lib/flagship/bundle';
import { App } from '../../space/src/App';

// Mock Worker client so UI tests run deterministically without downloading 64.8 MB weights.
vi.mock('@/lib/flagship/workerClient', () => ({
  FlagshipWorkerClient: class {
    async load() {
      return { backend: 'webgpu' as const, mode: 'worker' as const };
    }
    async ask() {
      return {
        answer: 'Mock reply',
        reasoning: 'Mock think',
        meta: {
          prompt_tokens: 120,
          prefill_reused_tokens: 80,
          answer_tokens: 12,
          reasoning_tokens: 4,
          seconds: 0.4,
          tok_s: 30.0,
          backend: 'webgpu' as const,
          provenance: 'weights_only' as const,
          grammar_locked: true,
          finish: 'stop',
          rendered: '<question>hello</question>',
          tool_calls: [],
        },
      };
    }
    terminate() {}
  },
}));

describe('Ned Kelly 100M Hugging Face Space helpers', () => {
  it('parses and round-trips shareable deep-link query params cleanly', () => {
    const parsed = parseSpaceUrlParams(
      '?ask=Compare%20Ned%20vs%20Liquid&autorun=1&tab=bouts&think=0&tools=1&grammar=0',
    );
    expect(parsed).toEqual({
      tab: 'bouts',
      ask: 'Compare Ned vs Liquid',
      autorun: true,
      think: false,
      tools: true,
      grammar: false,
    });

    const url = buildShareableSpaceUrl('https://nothing-up-ned-kelly-100m.hf.space/', parsed);
    expect(url).toContain('tab=bouts');
    expect(url).toContain('autorun=1');
    expect(url).toContain('think=0');
    expect(url).toContain('grammar=0');
    expect(url).not.toContain('tools=');
  });

  it('resolves bundle URL against document location, preserves HF __sign, and appends fallback mirror cleanly', () => {
    expect(resolveSpaceBundleUrl('https://nothing-up-ned-kelly-100m.hf.space/?ask=hi')).toBe(
      'https://nothing-up-ned-kelly-100m.hf.space/models/100m/',
    );
    expect(resolveSpaceBundleUrl('http://127.0.0.1:4173/index.html')).toBe(
      'http://127.0.0.1:4173/models/100m/',
    );
    const signed = resolveSpaceBundleUrl(
      'https://nothing-up-ned-kelly-100m.static.hf.space/?__theme=dark&__sign=jwt123',
    );
    expect(signed).toBe('https://nothing-up-ned-kelly-100m.static.hf.space/models/100m/?__sign=jwt123');
    expect(
      resolveFlagshipAssetUrls(signed, 'manifest.json', undefined, ['https://nothingup.org/models/100m/']),
    ).toEqual([
      'https://nothing-up-ned-kelly-100m.static.hf.space/models/100m/manifest.json?__sign=jwt123',
      'https://nothingup.org/models/100m/manifest.json',
    ]);
  });

  it('auto-warms only on desktop with sufficient memory', () => {
    expect(shouldAutoWarm({ innerWidth: 1280, deviceMemory: 8 })).toBe(true);
    expect(shouldAutoWarm({ innerWidth: 1280, deviceMemory: undefined })).toBe(true);
    expect(shouldAutoWarm({ innerWidth: 390, deviceMemory: 8 })).toBe(false);
    expect(shouldAutoWarm({ innerWidth: 1280, deviceMemory: 2 })).toBe(false);
  });

  it('defines 6 mission cards, 25 4:1 hybrid layers, exact memory breakdown, and 9 honest bouts', () => {
    expect(MISSION_CARDS).toHaveLength(6);
    expect(MISSION_CARDS.filter((c) => c.offlineSafe).length).toBeGreaterThanOrEqual(3);
    expect(LAYER_ARCHITECTURE).toHaveLength(25);
    expect(LAYER_ARCHITECTURE.filter((l) => l.kind === 'gdn')).toHaveLength(20);
    expect(LAYER_ARCHITECTURE.filter((l) => l.kind === 'nope')).toHaveLength(5);
    expect(MEMORY_BREAKDOWN.reduce((sum, s) => sum + s.mb, 0)).toBeCloseTo(64.8, 1);
    expect(FIGHT_CARD_BOUTS).toHaveLength(9);
    expect(HONEST_RIVAL_NOTES.length).toBeGreaterThanOrEqual(4);
    expect(formatBytesMb(64_796_112)).toBe('64.8');
  });

  it('contains zero mentions of the forbidden phrase across space/ source files', () => {
    const files = [
      '../../space/src/App.tsx',
      '../../space/src/lib/spaceConfig.ts',
      '../../space/src/lib/spaceMcp.ts',
      '../../space/src/components/TerminalTab.tsx',
      '../../space/src/components/InspectorTab.tsx',
      '../../space/src/components/McpTab.tsx',
      '../../space/src/components/BoutsTab.tsx',
    ];
    for (const rel of files) {
      const content = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
      expect(content.toLowerCase()).not.toContain('sovereign australia');
    }
  });
});

describe('Ned Kelly 100M Hugging Face Space App UI', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 390 });
    Object.defineProperty(navigator, 'onLine', { writable: true, configurable: true, value: true });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline in unit test')));
  });

  it('renders top status bar, switches all 4 tabs, and flips offline proof badge live', async () => {
    render(<App />);

    expect(screen.getByText('Ned Kelly 100M')).toBeTruthy();
    expect(screen.getByTestId('network-proof-pill').textContent).toContain('0 Cloud LLM Calls');

    // Simulate Airplane Mode
    act(() => {
      Object.defineProperty(navigator, 'onLine', { writable: true, configurable: true, value: false });
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByTestId('network-proof-pill').textContent).toContain('OFFLINE VERIFIED ✓');

    // Switch to Under the Hood
    fireEvent.click(screen.getByRole('button', { name: 'Under the Hood' }));
    expect(screen.getByText('Interactive Hull Visualiser')).toBeTruthy();
    expect(screen.getByText('Grammar-Locked JSON Mask')).toBeTruthy();

    // Switch to MCP Tools
    fireEvent.click(screen.getByRole('button', { name: /MCP Tools/ }));
    expect(screen.getByText('Connect Your Own MCP Server')).toBeTruthy();
    expect(screen.getAllByText('js.eval').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('browser.time')).toBeTruthy();

    // Switch to 9–0 Fight Card
    fireEvent.click(screen.getByRole('button', { name: '9–0 Fight Card' }));
    expect(screen.getByText('What a 65 MB Tool Is Actually For (Honest Corner)')).toBeTruthy();
    expect(screen.getByText('US$131.68')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Open Cost Calculator & Sources/i }).getAttribute('href')).toBe('https://nothingup.org/press/verify');
    expect(screen.getAllByRole('button', { name: 'Test This Bout Live →' })).toHaveLength(4);
  });
});
