// Configure the draft's embedding table. Saves/validates like the other parts; signing remains Shape-only.

import DraftSection from './DraftSection';
import EmbeddingsFields, { type EmbeddingsValue } from './EmbeddingsFields';

const PARAMS = ['embeddings', 'embed_dim', 'biases'] as const;

export default function DraftEmbeddings({ size, version, value, onSaved }: {
  size: string; version: number; value: EmbeddingsValue; onSaved: () => void;
}) {
  return <DraftSection size={size} version={version} value={value} onSaved={onSaved} params={PARAMS} prefix="model" noun="embedding"
    intro="Choose the embedding table. Saving validates the model; the values remain unsigned here."
    statusField
    Fields={EmbeddingsFields} />;
}
