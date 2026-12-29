import { TrainFromScratch, defaultRunSchema, type HintKind, type JsonSchema } from '@nothingup/factory-ui';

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
