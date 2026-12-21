import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import PassportBooks, { type PassportBooksData } from '@/components/islands/PassportBooks';
import type { BrowseShape } from '@/components/islands/LibraryLanguage';

const mockUseApi = vi.fn();
vi.mock('@/lib/useApi', () => ({
  useApi: (...args: unknown[]) => mockUseApi(...args),
}));

const corpusFixture: PassportBooksData = {
  run_id: '56acf2b6778804d91f2ec557d896a2d47174f4a5',
  name: '100m@c6-s6-simpo-v3-clean',
  ship: '100m',
  corpus_version: 'builds:56acf2b67788',
  stages: [
    {
      name: 'Stage 1 · 100m@c5-s1-base-s44',
      recipe: 'corpus_build:mcp-100m-stage1-75b-2k-v1',
      passes: 1,
      declared_books: 1544906,
      ids: [],
      tokens: 75_000_000_000,
      kind: 'pretrain',
      stage_run_id: '2aa4147691cffae5601d010c953a520d7753ab26',
      stage_run_name: '100m@c5-s1-base-s44',
      corpus_builds: [
        {
          id: 'mcp-100m-stage1-75b-2k-v1',
          name: '100M Stage 1 Foundation',
          kind: 'pretrain',
          asset_uri: 'az://thorp-shards/megashards/mcp-100m-stage1-75b-2k-v1',
          sha256: null,
          tokens: 75_000_000_000,
          documents: 1544906,
          mix_weight: 1.0,
        },
      ],
      corpus_sources: [
        {
          build_id: 'mcp-100m-stage1-75b-2k-v1',
          build_name: '100M Stage 1 Foundation',
          mix_weight: 1.0,
          source_key: 'dolma3-mix-150b',
          label: 'Dolma 3 Mix',
          share: 0.6,
          effective_share: 0.6,
          wing: 'english',
          licence: 'odc-by-1.0',
          tokens: 45_000_000_000,
          documents: null,
          source_url: 'https://huggingface.co/datasets/allenai/dolma3_mix-6T',
          notes: 'core english',
        },
        {
          build_id: 'mcp-100m-stage1-75b-2k-v1',
          build_name: '100M Stage 1 Foundation',
          mix_weight: 1.0,
          source_key: 'mcp-toucan-qwen3',
          label: 'Toucan Qwen3',
          share: 0.4,
          effective_share: 0.4,
          wing: 'skills',
          licence: 'apache-2.0',
          tokens: 30_000_000_000,
          documents: 526486,
          source_url: 'https://huggingface.co/datasets/Agent-Ark/Toucan-1.5M',
          notes: 'tool traces',
        },
      ],
    },
    {
      name: 'Stage 2 · 100m@c6-s6-simpo',
      recipe: 'corpus_build:mcp-100m-stage4a5-simpo-v3-clean',
      passes: 1,
      declared_books: 0,
      ids: [],
      tokens: 3_746_265,
      kind: 'simpo',
      stage_run_id: '56acf2b6778804d91f2ec557d896a2d47174f4a5',
      stage_run_name: '100m@c6-s6-simpo',
      corpus_builds: [
        {
          id: 'mcp-100m-stage4a5-simpo-v3-clean',
          name: 'SimPO v3 clean',
          kind: 'simpo',
          asset_uri: 'az://thorp-shards/sources/mcp-100m-v2/stage4a5_simpo_v3_clean.jsonl',
          sha256: 'a1941efd8d82cefd21fe9a0b7662f5fb573fe7099f0a05d496d1b511f879a28f',
          tokens: 3_746_265,
          documents: null,
          mix_weight: 1.0,
        },
      ],
      corpus_sources: [
        {
          build_id: 'mcp-100m-stage4a5-simpo-v3-clean',
          build_name: 'SimPO v3 clean',
          mix_weight: 1.0,
          source_key: 'stage4a5_simpo_v3_clean',
          label: 'SimPO v3 Clean Pairs',
          share: 1.0,
          effective_share: 1.0,
          wing: 'skills',
          licence: 'apache-2.0',
          tokens: 3_746_265,
          documents: null,
          source_url: null,
          notes: 'prompts_sha256 verified',
        },
      ],
    },
  ],
};

describe('PassportBooks', () => {
  beforeEach(() => {
    mockUseApi.mockReset();
    window.history.replaceState(null, '', '/library/passport?run=56acf2b6778804d91f2ec557d896a2d47174f4a5');
  });

  it('renders multi-stage corpus provenance without blocking on legacy browse data', () => {
    mockUseApi.mockReturnValue({ data: corpusFixture, error: null });
    render(<PassportBooks br={null} error={null} />);

    expect(screen.getByText(/Passport of 100m@c6-s6-simpo-v3-clean/)).toBeTruthy();
    expect(screen.getByText(/Stage 1 · 100m@c5-s1-base-s44 · pretrain/)).toBeTruthy();
    expect(screen.getByText(/Stage 2 · 100m@c6-s6-simpo · simpo/)).toBeTruthy();
    expect(screen.getByText('Download stage JSON')).toBeTruthy();
    expect(screen.getByText('Dolma 3 Mix').closest('a')?.getAttribute('href')).toBe('https://huggingface.co/datasets/allenai/dolma3_mix-6T');
    expect(screen.getByText(/voyage 2aa4147691cf/)).toBeTruthy();
    expect(screen.getByText(/sha256: unstamped/)).toBeTruthy();
  });

  it('filters by wing, licence, search, and switches stages cleanly', () => {
    mockUseApi.mockReturnValue({ data: corpusFixture, error: null });
    render(<PassportBooks br={null} error={null} />);

    // Filter by wing: skills -> only Toucan Qwen3 remains
    fireEvent.click(screen.getByRole('button', { name: 'wing: skills · 1' }));
    let rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByText('Toucan Qwen3')).toBeTruthy();

    // Clear wing filter, filter by licence: odc-by-1.0 -> only Dolma 3 Mix remains
    fireEvent.click(screen.getByRole('button', { name: 'wing: skills · 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'licence: odc-by-1.0 · 1' }));
    rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByText('Dolma 3 Mix')).toBeTruthy();

    // Search miss
    fireEvent.change(screen.getByLabelText('find a source in this stage'), { target: { value: 'zzzz' } });
    expect(screen.getByText('no sources match the current filters.')).toBeTruthy();

    // Switch to stage 2 -> resets filters and shows verified sha256
    fireEvent.click(screen.getByRole('button', { name: /Stage 2 · 100m@c6-s6-simpo/ }));
    expect(screen.getByText('SimPO v3 Clean Pairs')).toBeTruthy();
    expect(screen.getByText(/sha256: a1941efd8d82…/)).toBeTruthy();
  });

  it('preserves legacy book-list rendering when stage ids are present', () => {
    const legacyData: PassportBooksData = {
      run_id: 'legacy-run',
      name: '7m@c1',
      ship: '7m',
      corpus_version: 'au-v1',
      stages: [{ name: 'english', recipe: 'lists/au.csv', passes: 2, declared_books: 1, ids: ['pga-1'] }],
    };
    const br: BrowseShape = {
      books: [['pga-1', 'Such Is Life', 'Joseph Furphy', 'en', 'gutenberg-australia', 'novel', '', 1903, '', '', 180000, '', ''] as unknown as BrowseShape['books'][number]],
      kinds: {},
      languages: { en: 'English' },
      collections: [],
    };
    mockUseApi.mockReturnValue({ data: legacyData, error: null });
    render(<PassportBooks br={br} error={null} />);

    expect(screen.getByText('Such Is Life')).toBeTruthy();
    expect(screen.getByText(/lists\/au\.csv/)).toBeTruthy();
  });
});
