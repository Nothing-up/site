// The site's overlays, mounted once by the layout (and the page's agent bridge, lib/consoleAgent.ts): the one confirm question (lib/ask.ts) as a ui-sdk Alert Dialog,
// in the AlertDialog look (components/ui/classes.ts). ui-sdk keeps every dialog on one layer stack, so Escape and
// focus go to the topmost.
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui-sdk/react/alert-dialog';
import { buttonVariants } from '@/components/ui/button-variants';
import { ALERT_DIALOG_CONTENT, DIALOG_OVERLAY } from '@/components/ui/classes';
import { useEffect } from 'react';
import { ask, type Ask } from '@/lib/ask';
import { pageAgent } from '@/lib/consoleAgent';
import { btnCls } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

function Overlays() {
  // the page's agent bridge, made once at load so it sees every ui-sdk control from the start
  useEffect(() => { pageAgent(); }, []);
  return (
    <AlertDialog controller={ask.controller}>
      <AlertDialogBackdrop className={DIALOG_OVERLAY} />
      <AlertDialogContent<Ask> className={cn(ALERT_DIALOG_CONTENT, 'max-w-[min(32rem,calc(100%-2rem))] p-5 text-foreground')}>
        {(state) => (
          <>
            <div className="flex flex-col gap-2">
              <AlertDialogTitle className="text-lg font-semibold">{state.payload?.title ?? 'Are you sure?'}</AlertDialogTitle>
              {state.payload?.body ? <AlertDialogDescription className="text-sm text-muted-foreground">{state.payload.body}</AlertDialogDescription> : null}
            </div>
            <div className="flex justify-end gap-2">
              <AlertDialogClose className={btnCls('outline')}>{state.payload?.cancel ?? 'Cancel'}</AlertDialogClose>
              <AlertDialogClose value="confirm" data-agent-confirm={state.payload?.confirm ?? state.payload?.title}
                className={cn(buttonVariants({ variant: 'default', size: 'xs' }), 'text-sm')}>
                {state.payload?.ok ?? 'Continue'}
              </AlertDialogClose>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default withErrorBoundary(Overlays, 'Overlays');
