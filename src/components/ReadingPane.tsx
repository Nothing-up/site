// The reading pane (19 November, Justin: "we need to standardise a kindle type pane, which shows any long form
// text"). The book's reader was the Kindle layout: a pinned bar with the text size, then the prose in a book's
// type at a reading measure. This is that layout as one component, so every long-form text wears it: the book
// (/book/read), the charter (/purpose) and the Information Network's essays. The type is `.reading`
// (styles/reading.css); the bar and the page are `.readingpane`. The text size is the reader's own choice, kept in
// this browser and shared by every pane, so a size picked in the book is the size of the charter too.
//
// The pane is a sheet of e-ink paper, and a reader can highlight a passage and write a note on it, as on a Kindle
// (19 November): give the pane `notes` (which document this is) and ReadingNotes.tsx does the rest.
//
// 22 November, two modifiers. `fullscreen` puts a button in the bar that opens the sheet over the whole window —
// the charter, read as a page rather than a column (Justin: "the charter should be able to expanded to full page").
// `parchment` stops the sheet being e-ink: the charter wears an old page instead (Justin: "more weathered, kinda
// like how the US constitution would look like today"). Both are the pane's own, in styles/reading.css.
//
// From Astro, the text is the pane's children: <ReadingPane client:load title="…" notes={{…}}>…</ReadingPane>.
//
// 27 November, `onClose`: a pane opened over the page (a Library book, BookReader.tsx) starts as the full page and
// its Close button and Escape call `onClose` instead of folding it back into a column that is not there (Justin:
// "when reading a book from the library we need the full kindle experience the charter has").

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import '@/styles/reading.css';
import { btnCls } from '@/lib/ui';
import { useReadingNotes, type NotesTarget } from './ReadingNotes';
import { useFocusTrap } from '@/lib/useFocusTrap';
import { Tip } from '@/components/ui/tooltip';

const KEEP = 'thorp.reading.size';
const CHANGED = 'thorp:reading-size';
export const READING_SIZE = { min: 14, max: 26, start: 18 };

function stored(): number {
  try {
    const n = Number(localStorage.getItem(KEEP));
    return n >= READING_SIZE.min && n <= READING_SIZE.max ? n : READING_SIZE.start;
  } catch {
    return READING_SIZE.start;
  }
}

/** The reader's text size in pixels, and a setter that keeps it and tells every other pane on the page. */
export function useReadingSize(): [number, (n: number) => void] {
  const [size, setSize] = useState(READING_SIZE.start);
  useEffect(() => {
    setSize(stored());
    const on = (e: Event) => setSize((e as CustomEvent<number>).detail);
    window.addEventListener(CHANGED, on);
    return () => window.removeEventListener(CHANGED, on);
  }, []);
  const set = (n: number) => {
    const v = Math.max(READING_SIZE.min, Math.min(READING_SIZE.max, n));
    try { localStorage.setItem(KEEP, String(v)); } catch { /* blocked: this page keeps it until it closes */ }
    window.dispatchEvent(new CustomEvent(CHANGED, { detail: v }));
  };
  return [size, set];
}

import { withErrorBoundary } from '@/components/IslandErrorBoundary';
import { useShortcut } from '@ui-sdk/react/shortcuts';

function ReadingPane({ title, lead, tools, label, busy, notes, fullscreen, parchment, progress, onClose, footer, children }: {
  /** what is being read, at the start of the bar */
  title?: ReactNode;
  /** before the title: a way back */
  lead?: ReactNode;
  /** after the title, before the size: the pane's own controls (the book's page picker and download) */
  tools?: ReactNode;
  /** the pane's accessible name, when the title is not plain text */
  label?: string;
  busy?: boolean;
  /** which document this is, for highlights and notes; without it the pane has none */
  notes?: NotesTarget;
  /** offer the full page: the sheet leaves the flow and covers the window, its bar pinned at the top, Escape to leave */
  fullscreen?: boolean;
  /** an old page: aged parchment and browned ink, not e-ink */
  parchment?: boolean;
  /** a pane over the page: it opens as the full page, and Close or Escape calls this */
  onClose?: () => void;
  /** how far through the text, 0–1; drawn as a thin line at the foot of the bar */
  progress?: number;
  /** after the page, inside the sheet: the turn of the page */
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const [size, setSize] = useReadingSize();
  const [full, setFull] = useState(!!onClose);
  const [typeOpen, setTypeOpen] = useState(false);
  const leave = () => (onClose ? onClose() : setFull(false));
  const sheet = useRef<HTMLElement>(null);
  const page = useRef<HTMLElement>(null);
  const marks = useReadingNotes(notes, page);
  useFocusTrap(sheet, full, { autoFocus: false });

  // the full page: the sheet takes the window and the page behind it holds still. Escape, or the same button,
  // puts it back; the sheet takes the focus so a keyboard reader starts inside what now covers the screen.
  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = 'hidden';
    sheet.current?.focus({ preventScroll: true });
    return () => { root.style.overflow = was; };
  }, [full]); // eslint-disable-line react-hooks/exhaustive-deps
  useShortcut(full ? 'escape' : null, leave, { allowInInput: true, description: 'Put the page back' });

  const cls = ['readingpane', full ? 'expanded' : '', parchment ? 'parchment' : ''].filter(Boolean).join(' ');

  return (
    <section
      ref={sheet}
      className={cls}
      tabIndex={-1}
      aria-label={label ?? (typeof title === 'string' ? title : undefined)}
      aria-modal={full || undefined}
      role={full ? 'dialog' : undefined}
    >
      <div className="readbar">
        {lead}
        {title ? <span className="readingtitle">{title}</span> : null}
        {tools}
        <span className="readtools">
          {marks.button}
          {fullscreen || onClose ? (
            <Tip label={full ? 'Back to the page (Esc)' : 'Open the full page'}><button
              type="button"
              className={btnCls('ghost')}
              onClick={() => (full ? leave() : setFull(true))}
              aria-pressed={full}
              aria-label={full ? (onClose ? 'Close the reader' : 'Close the full page') : 'Open the full page'}
            >
              {full ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
              <span className="readtoolword">{full ? 'Close' : 'Full page'}</span>
            </button></Tip>
          ) : null}
          <div className="readtypewrap">
            <Tip label="Text size">
              <button type="button" className={btnCls('ghost')} aria-expanded={typeOpen} aria-label="Text size" onClick={() => setTypeOpen(!typeOpen)}>
                <span aria-hidden="true">Aa</span>
              </button>
            </Tip>
            {typeOpen ? (
              <div className="readtype" role="group" aria-label="Text size">
                <button type="button" className={btnCls('ghost')} onClick={() => setSize(size - 1)} disabled={size <= READING_SIZE.min} aria-label="Smaller text">A&minus;</button>
                <span className="readtypesize" aria-live="polite">{size}px</span>
                <button type="button" className={btnCls('ghost')} onClick={() => setSize(size + 1)} disabled={size >= READING_SIZE.max} aria-label="Larger text">A+</button>
              </div>
            ) : null}
          </div>
        </span>
        {typeof progress === 'number' ? (
          <span className="readprogress" role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.max(0, Math.min(1, progress)) * 100)}>
            <i style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }} />
          </span>
        ) : null}
      </div>
      {marks.panel}
      <article ref={page} className="readpage reading" style={{ fontSize: `${size}px` }} aria-busy={busy || undefined}>
        {children}
      </article>
      {footer}
      {marks.overlays}
    </section>
  );
}

export default withErrorBoundary(ReadingPane, 'ReadingPane');
