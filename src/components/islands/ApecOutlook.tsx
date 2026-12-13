// A document weighed, as a dialog off the APEC fresco's leaders' day (21 November, Justin: "a modal for the shenzen
// document which takes the 5 biggest pros and 5 biggest negatives from the shenzen document", then "we also need a
// document for APEC AI Initiative (2026–2030) with the 5 biggest pros and 5 biggest cons"). One dialog, two
// documents: the text is data (forum-apec-week.json, `outlook` and `aiInitiative`), each strength and weakness naming
// the document's own paragraphs (¶) and the sources that say so. The dialog is the shared Radix one (focus held inside, Esc closes), carved: a bay over a
// darkened room, the carving's dialog radius, the two columns lit in the status colours and nothing else.
import { useState } from 'react';
import { CircleCheck, CircleMinus, ScrollText } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import WEEK from '@/data/forum-apec-week.json';
import { Tip } from '@/components/ui/tooltip';

type Point = { title: string; text: string; para: string; src: string[] };
type Weighed = {
  docSrc: string; button: { title: string; sub: string }; kicker: string; title: string; lede: string;
  pros: Point[]; cons: Point[]; note: string;
};
const DOCS: Record<'outlook' | 'aiInitiative', Weighed> = { outlook: WEEK.outlook as Weighed, aiInitiative: WEEK.aiInitiative as Weighed };

const SOURCES = WEEK.sources;
const numOf = (k: string): number => SOURCES.findIndex((s) => s.key === k) + 1;

/** In the dialog a mark opens its source itself (the page's footnotes are behind the dialog). */
function Marks({ src }: { src: string[] }) {
  return (
    <sup className="aw-cite">
      {src.map((k, i) => {
        const s = SOURCES[numOf(k) - 1];
        return <Tip key={k} label={s?.label}><a href={s?.href} target="_blank" rel="noreferrer">{i ? ',' : ''}{numOf(k)}</a></Tip>;
      })}
    </sup>
  );
}

function Column({ kind, points }: { kind: 'pro' | 'con'; points: Point[] }) {
  const Icon = kind === 'pro' ? CircleCheck : CircleMinus;
  return (
    <section className={`ao-col ao-${kind}`} aria-label={kind === 'pro' ? 'five strengths' : 'five weaknesses'}>
      <h3 className="ao-colhead smallcaps"><Icon aria-hidden="true" />{kind === 'pro' ? 'Five strengths' : 'Five weaknesses'}</h3>
      <ol className="ao-points">
        {points.map((p, i) => (
          <li key={p.title}>
            <span className="ao-n" aria-hidden="true">{['I', 'II', 'III', 'IV', 'V'][i]}</span>
            <div>
              <b>{p.title}</b>
              <p>{p.text}{p.para ? <span className="ao-para"> {p.para}</span> : null}<Marks src={p.src} /></p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function ApecOutlook({ doc: which }: { doc: keyof typeof DOCS }) {
  const [open, setOpen] = useState(false);
  const O = DOCS[which];
  const doc = SOURCES.find((s) => s.key === O.docSrc);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* the dialog's own trigger, so closing the dialog hands focus back to it */}
      <DialogTrigger className="ao-open">
        <ScrollText aria-hidden="true" />
        <span><b>{O.button.title}</b><small>{O.button.sub}</small></span>
      </DialogTrigger>
      <DialogContent className="ao-dialog">
        <div className="ao-bay bay">
          <header className="ao-head">
            <span className="smallcaps ao-kicker">{O.kicker}</span>
            <DialogTitle className="ao-title">{O.title}</DialogTitle>
            <DialogDescription className="ao-lede">{O.lede}</DialogDescription>
            <hr className="scalerule ao-rule" />
          </header>
          <div className="ao-cols">
            <Column kind="pro" points={O.pros} />
            <Column kind="con" points={O.cons} />
          </div>
          <footer className="ao-foot">
            <span>{O.note}</span>
            {doc ? <a href={doc.href} target="_blank" rel="noreferrer">Read the whole text →</a> : null}
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
