// Phase 6 verification gate: `$defs`/`anyOf` schema resolution, `x-backends`/`x-hashed` metadata,
// lossless arbitrary-depth YAML round-trip (`execution`, `phases[]`, `rl`, `optim.decision_loss`),
// and `MAX_TS_ANY = 0` static guard on the Factory shipbuilder modules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problems, resolveSchema, type JsonSchema } from '../../src/lib/runSchema.ts';
import { parseSpecYaml, serializeSpecYaml } from '../../src/lib/specYaml.ts';

const SITE_ROOT = join(import.meta.dirname, '..', '..');
const FACTORY_UI_SRC = join(SITE_ROOT, 'node_modules', '@nothingup', 'factory-ui', 'src');
const RUN_SCHEMA = JSON.parse(
  readFileSync(join(FACTORY_UI_SRC, 'data', 'run.schema.json'), 'utf8'),
) as JsonSchema;

test('resolveSchema dereferences #/$defs and unwraps nullable anyOf unions with x-hashed/x-backends intact', () => {
  const props = RUN_SCHEMA.properties ?? {};
  assert.ok(props.execution, 'expected execution property in run.schema.json');
  const execResolved = resolveSchema(props.execution, RUN_SCHEMA);
  assert.equal(execResolved.type, 'object');
  assert.equal(execResolved['x-hashed'], false);
  assert.ok(execResolved.properties?.kernels);
  assert.ok(execResolved.properties?.defer_generative_evals);

  assert.ok(props.phases, 'expected phases property in run.schema.json');
  const phasesResolved = resolveSchema(props.phases, RUN_SCHEMA);
  assert.equal(phasesResolved.type, 'array');
  assert.equal(phasesResolved['x-hashed'], true);
  const phaseItem = resolveSchema(phasesResolved.items!, RUN_SCHEMA);
  assert.equal(phaseItem.type, 'object');
  assert.ok(phaseItem.properties?.positions);

  // PhaseSpec.positions must enforce canonical 'nope' and reject 'none'
  const posRule = resolveSchema(phaseItem.properties!.positions, RUN_SCHEMA);
  assert.ok(Array.isArray(posRule.enum));
  assert.equal(posRule.enum.includes('nope'), true);
  assert.equal(posRule.enum.includes('none'), false);
});

test('lossless arbitrary-depth YAML round-trip preserves execution, 3-stage phases, rl, and decision_loss', () => {
  const spec: Record<string, unknown> = {
    name: '70m@c30-olmicro-4to1-gdn-nope',
    seed: 42,
    data: {
      mix: {
        'hf://datasets/demiton/thorp/english': 0.55,
        'hf://datasets/demiton/thorp/long-context': 0.45,
      },
      passes: 1,
    },
    tokeniser: { vocab: 16384 },
    model: {
      family: 'gpt',
      preset: '70m',
      layers: 10,
      width: 512,
      heads: 8,
      kv_heads: 2,
      head_dim: 128,
      ffn_ratio: 4.75,
      context: 2048,
      pattern: '4x(deltanet:neg_eigval,hd=128) + 1x(attn:nope,hd=128)',
      feed_forward: 'swiglu',
      norm: 'rmsnorm',
      positions: 'nope',
      qk_norm: true,
      doc_mask: true,
    },
    optim: {
      lr: 0.001,
      betas: [0.9, 0.95],
      weight_decay: 0.1,
      grad_clip: 1,
      batch_tokens: 65536,
      schedule: 'wsd-slope',
      decision_loss: {
        weight: 1,
        slots: [
          {
            trigger_token: '<rate>',
            classes: ['<G>', '<PG>', '<M>', '<MA15+>', '<R18+>', '<X18+>', '<RC>'],
            ordered: true,
            emd_weight: 0.25,
            label_smoothing: 0.02,
          },
        ],
      },
    },
    execution: {
      kernels: 'auto',
      dist_strategy: 'auto',
      grad_comm_dtype: 'bf16',
      sync_every: 16,
      ema_device: 'auto',
      defer_generative_evals: true,
      tensor_core_align: 64,
    },
    phases: [
      { name: 'pretrain', until_frac: 0.8, context: 2048, schedule: 'wsd-slope', lr_scale: [1, 0.85] },
      { name: 'midtrain_aims', until_frac: 0.92, context: 4096, schedule: 'linear', loss_mask: 'assistant' },
      { name: 'long_context', until_frac: 1, context: 8192, positions: 'nope', schedule: 'cosine' },
    ],
    rl: {
      mode: 'rft_then_grpo',
      steps: 600,
      group_size: 16,
      max_turns: 3,
      kl_beta: 0.01,
      dr_grpo: true,
      verifiers: ['v8_sandbox', 'ontology_v2', 'json_schema_ast', 'when2call_restraint', 'au_ratings'],
    },
  };

  assert.deepEqual(problems(spec, RUN_SCHEMA), []);
  const yamlText = serializeSpecYaml(spec);
  const roundTripped = parseSpecYaml(yamlText);
  assert.deepEqual(roundTripped, spec);
  assert.deepEqual(problems(roundTripped, RUN_SCHEMA), []);
});

test('MAX_TS_ANY = 0 across Factory shipbuilder and schema modules', () => {
  const files = [
    join(FACTORY_UI_SRC, 'lib', 'runSchema.ts'),
    join(FACTORY_UI_SRC, 'lib', 'specYaml.ts'),
    join(FACTORY_UI_SRC, 'lib', 'factoryGlossary.ts'),
    join(FACTORY_UI_SRC, 'components', 'islands', 'Factory.tsx'),
  ];
  const anyPattern = /(?::\s*any\b|\bas\s+any\b|<any>)/g;
  for (const fp of files) {
    const src = readFileSync(fp, 'utf8');
    const hits = src.match(anyPattern) ?? [];
    assert.equal(hits.length, 0, `unexpected explicit 'any' in ${fp}: ${hits.join(', ')}`);
  }
});
