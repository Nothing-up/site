// Persona vectors, a page of Ends of Invention's discoveries (13 November, Justin: "where would persona vectors fit into
// discoveries?", then "a page in Discoveries"): a representation (a character trait is a direction in the hidden
// state) of internals, placed beside Traits on the two axes. Qwen3 4B is the only model read, and its
// reading is part of the fixed copy the other pages use (data/discoveries.json).

import { cardCls, crumbCls, emptyCls } from '@/lib/ui';
import { personasHtml, type PersonaProbeData } from '@/scripts/views/discoveries';
import { SLEEPER_DISCOVERIES as DB } from '@/lib/discoveryPaths';

export default function PersonaVectors({ data, waiting }: { data: PersonaProbeData | null; waiting: string }) {
  return (
    <>
      <h1>
        <a className={crumbCls('back')} href={DB}>← discoveries</a>{' '}
        Persona vectors{' '}
        <span className="q">a character trait (kindness, honesty, caution, curiosity, humility or formality) is a direction in a model's hidden state that can be read, monitored and steered (Chen et al. 2025). It sits with <a href={`${DB}/kind-of-claim/representations`}>the representations</a>, beside <a href={`${DB}/traits`}>our ships' traits</a></span>
      </h1>
      <section className={cardCls(false, 'panel')}>
        <h2>Qwen3 4B <span className="note">the residual-stream directions for six character traits, read by contrastive system prompts (thorp.persona_vectors): each direction's norm, its projection on a plain prompt, and how far the traits share a direction</span></h2>
        {data ? <div dangerouslySetInnerHTML={{ __html: personasHtml(data) }} /> : <div className={emptyCls()}>{waiting}</div>}
      </section>
    </>
  );
}
