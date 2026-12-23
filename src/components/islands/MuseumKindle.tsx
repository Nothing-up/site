// "Send to Kindle" for a museum exhibit (23 December 2026). The epub is made here, in the visitor's browser, when they
// ask for it (lib/museumReading.ts): the museum's guide, and the Library's text after it where there is one. The dialog
// is the book's own (KindleDialog.tsx): download, then email it to the Kindle or drop it on Amazon's page. `ghost` is the
// button in the reading pane's bar, which drops its words on a phone as the bar's other buttons do.

import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { btnCls } from '@/lib/ui';
import KindleDialog, { type KindleFile } from '../KindleDialog';
import { bookChapters, bookOf, epubName, guide, loadBook, readingEpub, type ReadChapter, type ReadingExhibit, type ReadingLender, type ReadingWing } from '@/lib/museumReading';

export default function MuseumKindle({ e, lenders, wings, ghost = false }: { e: ReadingExhibit; lenders: ReadingLender[]; wings: ReadingWing[]; ghost?: boolean }) {
  const [file, setFile] = useState<KindleFile | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.href); }, [file]);

  const make = async (): Promise<void> => {
    setBusy(true);
    const book = bookOf(e.key);
    let rest: ReadChapter[] = [];
    let rights = '';
    let missing = '';
    if (book) {
      try {
        const b = await loadBook(book.id);
        rest = bookChapters(b);
        rights = b.rights;
      } catch (err) {
        missing = `${book.title} could not be added: ${err instanceof Error ? err.message : String(err)}. This file has the museum’s guide only.`;
      }
    }
    const bytes = readingEpub(e, [guide(e, lenders, wings), ...rest], rest.length ? book : null, rights);
    setFile({
      title: e.title, what: rest.length ? 'the guide and the text' : 'the guide', downloadName: epubName(e.title), bytes: bytes.length,
      href: URL.createObjectURL(new Blob([bytes], { type: 'application/epub+zip' })), warning: missing || undefined,
    });
    setBusy(false);
    setOpen(true);
  };

  return (
    <>
      <button type="button" className={btnCls(ghost ? 'ghost' : 'outline')} onClick={() => void make()} disabled={busy} aria-busy={busy || undefined} aria-label={`Send ${e.title} to a Kindle`}>
        <Send aria-hidden="true" /><span className={ghost ? 'readtoolword' : undefined}>{busy ? 'Making the file…' : 'Send to Kindle'}</span>
      </button>
      {file ? <KindleDialog open={open} onOpenChange={setOpen} file={file} /> : null}
    </>
  );
}
