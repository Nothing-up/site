// The reading pane's highlights and notes (19 November): select a passage and a small bar offers Highlight or Note,
// as a Kindle does; a marked passage opens its note when it is clicked; the Notes list in the pane's bar holds every
// clipping on the document, goes to each, and exports them as Markdown in the shape of the Kindle notes files in
// docs/writings. The keeping (the store for the owner, this browser for a visitor) and the finding are
// lib/readingNotes.ts.

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Download, Highlighter, NotebookPen, StickyNote, Trash2, X } from 'lucide-react';
import { Dialog, DialogContent } from '@ui-sdk/react/dialog';
import { btnCls } from '@/lib/ui';
import {
  NOTES_EVENT, anchorFor, dropNote, newId, notesFor, notesIn, notesMarkdown, paint, pointUnder, putNote, rangeFor, unpaint,
  type Keeping, type ReadingNote,
} from '@/lib/readingNotes';
import { Tip } from '@/components/ui/tooltip';
import { useShortcut } from '@ui-sdk/react/shortcuts';

export interface NotesTarget {
  /** the document: 'charter', 'writings', 'book:<page>' */
  doc: string;
  /** where in it, as the export names it: the page or chapter */
  where: string;
  /** the work, for the export's title: 'Nothing Up (v18)' */
  title: string;
}

type Anchor = Pick<ReadingNote, 'quote' | 'prefix' | 'suffix'>;
type Spot = { top: number; left: number };
type Editing = { spot: Spot; note: ReadingNote; fresh: boolean };

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
/** the note box's height, about: its quote, three lines of note and its buttons */
const EDITOR_H = 170;

/** Where a floating bar goes for a passage: above it when there is room under the pinned bars (about 150px of
 *  header, trail and the pane's own bar), else below it, so it never covers the passage it is about. */
function spotFor(rect: DOMRect, width: number, height: number): Spot {
  const top = rect.top - height - 10 > 150 ? rect.top - height - 10 : rect.bottom + 10;
  const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2));
  return { top, left };
}

export function useReadingNotes(target: NotesTarget | undefined, page: RefObject<HTMLElement | null>): {
  button: ReactNode; panel: ReactNode; overlays: ReactNode;
} {
  const pane = useId();
  const doc = target?.doc ?? '';
  const [notes, setNotes] = useState<ReadingNote[]>([]);
  const [kept, setKept] = useState<Keeping>('store');
  const [trouble, setTrouble] = useState('');
  const [found, setFound] = useState<Map<string, Range>>(new Map());
  const [open, setOpen] = useState(false);
  const [offer, setOffer] = useState<{ spot: Spot; anchor: Anchor; rect: DOMRect } | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [draft, setDraft] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);

  // the document's notes, and every change to them from any pane on the page
  useEffect(() => {
    if (!doc) return;
    let live = true;
    const read = () => {
      notesFor(doc)
        .then((r) => { if (live) { setNotes(r.notes); setKept(r.kept); setTrouble(''); } })
        .catch((e: unknown) => { if (live) setTrouble(`the notes could not be read: ${e instanceof Error ? e.message : String(e)}`); });
    };
    read();
    window.addEventListener(NOTES_EVENT, read);
    return () => { live = false; window.removeEventListener(NOTES_EVENT, read); };
  }, [doc]);

  // find each note's passage on the page, again whenever the page's text changes (the book turns a page)
  const locate = useCallback(() => {
    const root = page.current;
    if (!root) return;
    const map = new Map<string, Range>();
    for (const n of notes) {
      const r = rangeFor(root, n);
      if (r) map.set(n.id, r);
    }
    setFound(map);
    paint(pane, notes.filter((n) => !n.note.trim() && map.has(n.id)).map((n) => map.get(n.id)!),
      notes.filter((n) => n.note.trim() && map.has(n.id)).map((n) => map.get(n.id)!));
  }, [notes, page, pane]);

  useEffect(() => {
    if (!doc) return;
    locate();
    const root = page.current;
    if (!root) return;
    let t = 0;
    const seen = new MutationObserver(() => { window.clearTimeout(t); t = window.setTimeout(locate, 150); });
    seen.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { seen.disconnect(); window.clearTimeout(t); };
  }, [doc, locate, page]);

  useEffect(() => () => unpaint(pane), [pane]);

  // a selection inside the page offers Highlight and Note
  useEffect(() => {
    if (!doc) return;
    let t = 0;
    const look = () => {
      const root = page.current;
      const sel = window.getSelection();
      if (!root || !sel || sel.isCollapsed || !sel.rangeCount) { setOffer(null); return; }
      const range = sel.getRangeAt(0);
      const anchor = anchorFor(root, range);
      if (!anchor) { setOffer(null); return; }
      const rect = range.getBoundingClientRect();
      setOffer({ spot: spotFor(rect, 196, 38), anchor, rect });
    };
    const onChange = () => { window.clearTimeout(t); t = window.setTimeout(look, 180); };
    const onScroll = () => setOffer(null);
    document.addEventListener('selectionchange', onChange);
    // the page scrolls inside .pagebody now; a scroll event does not bubble, so listen in the capture phase
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener('selectionchange', onChange);
      window.removeEventListener('scroll', onScroll, { capture: true } as EventListenerOptions);
      window.clearTimeout(t);
    };
  }, [doc, page]);

  // a click on a marked passage opens its note
  useEffect(() => {
    const root = page.current;
    if (!doc || !root) return;
    const onClick = (e: MouseEvent) => {
      if (!window.getSelection()?.isCollapsed) return;
      if ((e.target as Element).closest('a, button, select, input, textarea')) return;
      const at = pointUnder(e.clientX, e.clientY);
      if (!at) return;
      const hit = notes.find((n) => {
        const r = found.get(n.id);
        try { return r ? r.isPointInRange(at[0], at[1]) : false; } catch { return false; }
      });
      if (!hit) return;
      const rect = found.get(hit.id)!.getBoundingClientRect();
      setDraft(hit.note);
      setEditing({ spot: spotFor(rect, 320, EDITOR_H), note: hit, fresh: false });
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [doc, found, notes, page]);

  useEffect(() => { if (editing) requestAnimationFrame(() => box.current?.focus()); }, [editing]);
  // Escape puts away the offer; the editor is a ui-sdk dialog and closes on its own Escape (which clears the offer too)
  useShortcut(offer && !editing ? 'escape' : null, () => setOffer(null), { allowInInput: true, description: 'Put away the note offer' });

  if (!target) return { button: null, panel: null, overlays: null };

  const make = (anchor: Anchor): ReadingNote => ({ id: newId(), doc, ...anchor, note: '', where: target.where, title: target.title, at: new Date().toISOString() });
  // a save that fails is said in the notes list's place, never swallowed
  const keep = (job: Promise<void>) => job.then(() => setTrouble('')).catch((e: unknown) => {
    setTrouble(`not saved: ${e instanceof Error ? e.message : String(e)}`);
    setOpen(true);
  });
  const highlight = () => {
    if (!offer) return;
    keep(putNote(make(offer.anchor)));
    window.getSelection()?.removeAllRanges();
    setOffer(null);
  };
  const startNote = () => {
    if (!offer) return;
    setDraft('');
    setEditing({ spot: spotFor(offer.rect, 320, EDITOR_H), note: make(offer.anchor), fresh: true });
    setOffer(null);
  };
  const save = () => {
    if (!editing) return;
    keep(putNote({ ...editing.note, note: draft.trim() }));
    window.getSelection()?.removeAllRanges();
    setEditing(null);
  };
  const remove = (id: string) => { keep(dropNote(id)); setEditing(null); };
  const goTo = (n: ReadingNote) => {
    const r = found.get(n.id);
    const el = r?.startContainer.parentElement;
    if (!r || !el) return;
    el.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    const rect = r.getBoundingClientRect();
    setDraft(n.note);
    setEditing({ spot: spotFor(rect, 320, EDITOR_H), note: n, fresh: false });
  };
  const exportAll = async () => {
    const family = doc.split(':')[0];
    let all: ReadingNote[];
    try { all = await notesIn(family); } catch (e) { setTrouble(`the export could not read the notes: ${e instanceof Error ? e.message : String(e)}`); return; }
    const blob = new Blob([notesMarkdown(target.title, all)], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `reading-notes-${family}-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const button = (
    <Tip label={kept === 'store' ? 'your highlights and notes on this, kept in the store' : 'your highlights and notes on this, kept in this browser (log in to keep them in the store)'}><button type="button" className={btnCls('ghost')} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`Notes${notes.length ? ` (${notes.length})` : ''}`}>
      <NotebookPen aria-hidden="true" /><span className="readtoolword">Notes{notes.length ? ` ${notes.length}` : ''}</span>
    </button></Tip>
  );

  const panel = open ? (
    <div className="readnotes" role="region" aria-label="Your highlights and notes">
      <div className="readnoteshead">
        <b>Your highlights and notes</b>
        <span>{kept === 'store' ? 'kept in the store' : <>kept in this browser · <a href={`/login?next=${encodeURIComponent(location.pathname)}`}>log in</a> to keep them in the store</>} · select any passage to add one</span>
        <Tip label="every highlight and note on this, as Markdown"><button type="button" className={btnCls('ghost')} onClick={() => void exportAll()}><Download aria-hidden="true" />Export</button></Tip>
        <button type="button" className={btnCls('ghost')} onClick={() => setOpen(false)} aria-label="Close the notes"><X aria-hidden="true" /></button>
      </div>
      {trouble ? <p className="readnotestrouble" role="alert">{trouble}</p> : null}
      {notes.length ? (
        <ol className="readnoteslist">
          {notes.map((n) => (
            <li key={n.id} className={found.has(n.id) ? '' : 'lost'}>
              <q>{oneLine(n.quote)}</q>
              {n.note.trim() ? <p>{n.note}</p> : null}
              <span className="readnotesacts">
                {found.has(n.id)
                  ? <button type="button" onClick={() => goTo(n)}>{n.note.trim() ? 'Go to and edit' : 'Go to'}</button>
                  : <em>not found on this page now</em>}
                <button type="button" onClick={() => remove(n.id)} aria-label="Delete this clipping"><Trash2 aria-hidden="true" /></button>
              </span>
            </li>
          ))}
        </ol>
      ) : <p className="readnotesnone">Nothing marked yet. Select a passage and choose Highlight or Note.</p>}
    </div>
  ) : null;

  const overlays = (
    <>
      {offer && !editing ? (
        <div className="readoffer" style={{ top: offer.spot.top, left: offer.spot.left }} role="toolbar" aria-label="Mark this passage">
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={highlight}><Highlighter aria-hidden="true" />Highlight</button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={startNote}><StickyNote aria-hidden="true" />Note</button>
        </div>
      ) : null}
      {/* a dialog beside the page (ui-sdk, 10 December): Escape closes it, focus goes back where it was, and the
          console's model can read the note and press Save */}
      <Dialog open={editing != null} modal={false} onOpenChange={(open) => { if (!open) { setEditing(null); setOffer(null); } }}>
      {editing ? (
        <DialogContent className="readnoteedit" style={{ top: editing.spot.top, left: editing.spot.left }} aria-label="Your note">
          <q>{oneLine(editing.note.quote).slice(0, 160)}{oneLine(editing.note.quote).length > 160 ? '…' : ''}</q>
          <textarea
            ref={box}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save(); } }}
            rows={3}
            placeholder={editing.fresh ? 'Your note on this passage' : 'Add a note, or leave it a highlight'}
            aria-label="Your note"
          />
          <span className="readnoteeditacts">
            {!editing.fresh ? <button type="button" onClick={() => remove(editing.note.id)}><Trash2 aria-hidden="true" />Delete</button> : null}
            <button type="button" onClick={() => setEditing(null)}>Cancel</button>
            <button type="button" className="save" onClick={save}>Save</button>
          </span>
        </DialogContent>
      ) : null}
      </Dialog>
    </>
  );

  return { button, panel, overlays };
}
