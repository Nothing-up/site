import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PipelinesStudio, SimpleScratchBench } from '@nothingup/factory-ui';

const MOCK_CATALOGUE = {
  templates: [
    {
      id: 'us-healthcare',
      name: 'US Healthcare & Clinical Pack',
      badge: 'US · FDA · ClinicalTrials · FHIR US Core · PMC',
      vertical: 'health',
      region: 'US',
      wing: 'knowledge',
      licence_id: 'cc-by-4.0',
      about: 'US federal & clinical sources.',
      sources: [
        {
          kind: 'openfda',
          label: 'OpenFDA Human Prescription Drug Monographs',
          rights: 'public-domain-us-gov',
          endpoint: 'drug/label',
          search: 'openfda.product_type:"HUMAN PRESCRIPTION DRUG"',
          max_records: 100,
        },
        {
          kind: 'clinical_trials',
          label: 'ClinicalTrials.gov US Interventional Studies',
          rights: 'public-domain-us-gov',
          condition: 'cardiology OR oncology',
          country: 'United States',
          max_records: 100,
        },
      ],
    },
    {
      id: 'us-agriculture',
      name: 'US Agriculture · USDA & Land-Grant Agronomy Pack',
      badge: 'US · USDA · Irrigation & Crops',
      vertical: 'agriculture',
      region: 'US',
      wing: 'knowledge',
      licence_id: 'cc-by-4.0',
      about: 'US soil taxonomy and irrigation.',
      sources: [],
    },
  ],
  connectors: [
    {
      kind: 'openfda',
      label: 'OpenFDA Clinical & Regulatory API',
      badge: 'US Public Domain',
      default_rights: 'public-domain-us-gov',
      about: 'FDA drug labels',
      fields: [{ key: 'endpoint', label: 'Endpoint', placeholder: 'drug/label' }],
    },
    {
      kind: 'clinical_trials',
      label: 'ClinicalTrials.gov API v2',
      badge: 'US Trials',
      default_rights: 'public-domain-us-gov',
      about: 'Trials',
      fields: [{ key: 'country', label: 'Country filter', placeholder: 'United States' }],
    },
  ],
  licences: [
    { id: 'public-domain-us-gov', label: 'US Federal Public Domain', posture: 'commercial_clean', commercial_allowed: true, shareable: true },
    { id: 'cc-by-4.0', label: 'CC BY 4.0', posture: 'commercial_attributed', commercial_allowed: true, shareable: true },
    { id: 'own', label: 'Own Private Text', posture: 'commercial_clean', commercial_allowed: true, shareable: false },
  ],
  target_sizes: [
    { id: '70m', label: 'Edge 70M (16k SPM-BPE)', tokeniser_id: 'tok70' },
    { id: '32k-byte-bpe', label: 'Unified 32k Regex Byte-BPE', tokeniser_id: 'tok32' },
  ],
  shared_packs: [],
};

const SHARDED_US_PACK = {
  pipeline_id: '01JUSHEALTHPACK00000000001',
  owner_username: 'justin',
  slug: 'us-healthcare-clinical-pack',
  name: 'US Healthcare & Clinical Pack',
  vertical: 'health',
  region: 'US',
  wing: 'knowledge',
  licence_id: 'cc-by-4.0',
  effective_licence: 'cc-by-4.0',
  licence_posture: 'commercial_attributed',
  commercial_allowed: true,
  visibility: 'private',
  target_sizes: ['70m', '32k-byte-bpe'],
  sources: MOCK_CATALOGUE.templates[0].sources,
  status: 'sharded',
  stats: { documents: 180, primary_tokens: 2_400_000 },
  shard_manifests: {
    '70m': {
      pack_id: 'user-pack-justin-us-healthcare-70m',
      store_uri: 'hf://buckets/nothing-up/thorp-shards/70m/users/justin/us-healthcare-clinical-pack',
      manifest_key: 'cargo/manifests/user-pack-justin-us-healthcare-70m.json',
      tokeniser_id: 'db9a6d2a9822',
      chunks: 2,
      files: 4,
      bytes: 4_800_000,
      tokens: 2_400_000,
    },
  },
};

beforeEach(() => {
  delete (window as { __thorpLogin?: unknown }).__thorpLogin;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/login')) {
        return new Response(JSON.stringify({ logged_in: true, username: 'justin' }), { status: 200 });
      }
      if (url.includes('/api/factory/pipelines/catalogue')) {
        return new Response(JSON.stringify(MOCK_CATALOGUE), { status: 200 });
      }
      if (url.endsWith('/api/factory/pipelines')) {
        return new Response(
          JSON.stringify({ mine: [SHARDED_US_PACK], shared: [], username: 'justin', login: false }),
          { status: 200 },
        );
      }
      if (url.includes('/api/factory/pipelines/save')) {
        return new Response(JSON.stringify({ ok: true, pipeline: SHARDED_US_PACK }), { status: 200 });
      }
      if (url.includes('/api/factory/pipelines/run')) {
        return new Response(
          JSON.stringify({ ok: true, pipeline: { ...SHARDED_US_PACK, status: 'running', stats: { stage: 'pushing_hf' } } }),
          { status: 200 },
        );
      }
      if (url.includes('/api/factory/ship-classes')) {
        return new Response(JSON.stringify({ classes: [], available: false }), { status: 200 });
      }
      if (url.includes('/api/factory/library-eligibility')) {
        return new Response(JSON.stringify({}), { status: 200 });
      }
      if (url.includes('/api/factory/compose')) {
        return new Response(JSON.stringify({ valid: true, sailable: true }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('PipelinesStudio loads US Healthcare starter template, displays HF shard manifests, and triggers shard push', async () => {
  render(<PipelinesStudio />);

  await waitFor(() => {
    expect(screen.getByDisplayValue(/OpenFDA Human Prescription Drug Monographs/i)).toBeTruthy();
    expect(screen.getByText(/hf:\/\/buckets\/nothing-up\/thorp-shards\/70m\/users\/justin/i)).toBeTruthy();
  });

  // Trigger Build & Push to HF Shards
  fireEvent.click(screen.getByRole('button', { name: /Build & Push to HF Shards/i }));
  await waitFor(() => {
    expect(screen.getByText(/pushing chunks to Hugging Face shards/i)).toBeTruthy();
  });
});

test('SimpleScratchBench lists user-sharded regional packs and attaches them on click', async () => {
  render(<SimpleScratchBench />);

  const packBtn = await screen.findByRole('button', { name: /US Healthcare & Clinical Pack/i });
  expect(packBtn.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(packBtn);
  expect(packBtn.getAttribute('aria-pressed')).toBe('true');
});

test('PipelinesStudio skips authenticated /api/factory/pipelines fetch when signed out', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      calls.push(url);
      if (url.includes('/api/login')) {
        return new Response(JSON.stringify({ logged_in: false }), { status: 200 });
      }
      if (url.includes('/api/factory/pipelines/catalogue')) {
        return new Response(JSON.stringify(MOCK_CATALOGUE), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }),
  );

  render(<PipelinesStudio />);
  await waitFor(() => {
    expect(screen.getByDisplayValue(/OpenFDA Human Prescription Drug Monographs/i)).toBeTruthy();
  });
  expect(calls.some((u) => u.endsWith('/api/factory/pipelines'))).toBe(false);
});
