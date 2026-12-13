// A queue card's window (Expeditions' queue, 10 December): ui-sdk's Dialog in the carved frame (global.css .qv-dialog).
import type { KeyboardEvent, ReactNode } from 'react';
import { Dialog, DialogBackdrop, DialogContent } from '@ui-sdk/react/dialog';

export type QueueDialogNav = {
  pos: number;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
};

/** A queue card's window (ui-sdk's Dialog, 10 December): the top layer, the page inert and still, Escape and a press
 *  on the backdrop close it, focus goes back where it was, and the console's model can read the card and press its
 *  controls. ArrowLeft/ArrowRight step through the queue, except while a field has the keys. */
export function QueueDialog({ onClose, nav, labelledBy, children }: { onClose: () => void; nav?: QueueDialogNav; labelledBy: string; children: ReactNode }) {
  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    const target = e.target as HTMLElement | null;
    if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.closest('[data-slot="select-trigger"]'))) return;
    if (e.key === 'ArrowLeft' && nav?.onPrev) { e.preventDefault(); nav.onPrev(); }
    else if (e.key === 'ArrowRight' && nav?.onNext) { e.preventDefault(); nav.onNext(); }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogBackdrop className="qv-backdrop" />
      <DialogContent className="qv-dialog bay" aria-labelledby={labelledBy} onKeyDown={onKey}>
        {children}
      </DialogContent>
    </Dialog>
  );
}
