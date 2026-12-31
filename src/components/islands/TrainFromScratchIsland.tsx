import TrainFromScratch from '@nothingup/factory-ui/components/islands/TrainFromScratch';
import defaultRunSchema from '@nothingup/factory-ui/data/run.schema.json';
import type { HintKind } from '@nothingup/factory-ui/lib/specYaml';
import type { JsonSchema } from '@nothingup/factory-ui/lib/runSchema';

const schema = defaultRunSchema as unknown as JsonSchema;
const hints: { specs: number; values: Record<string, string[]>; kinds: Record<string, HintKind> } = {
  specs: 0,
  values: {},
  kinds: {},
};
const examples: { file: string; flat: Record<string, unknown>; skipped: string[] }[] = [];

export default function TrainFromScratchIsland() {
  return <TrainFromScratch schema={schema} schemaVersion={1} hints={hints} examples={examples} />;
}
