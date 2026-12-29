// Lightweight lazy shell for the chat console (mounted on every page via Layout.astro).
// Until the user clicks the bottom-right Chat pill, presses ⌘J, or triggers a `thorp:chat`/`thorp:ask`
// event, none of the 2,300+ lines of chat drawer, provider streaming, or rich-text code is loaded.

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

export { SAMPLING_DEFAULTS, type Sampling } from '@/lib/chatConsoleModel';

const ChatConsoleInner = lazy(() => import('../chat/ChatConsoleInner'));

function ChatConsoleShell() {
  const [activated, setActivated] = useState(false);
  const [initialOpen, setInitialOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const queuedEvents = useRef<Event[]>([]);
  const jHint = useShortcutHint('mod+j');

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Boot the page agent lazily on first chat activation (pill click, ⌘J, thorp:chat, or thorp:ask).
  useEffect(() => {
    if (!activated) return;
    void import('@/lib/consoleAgent').then((m) => m.pageAgent());
  }, [activated]);

  // Intercept `mod+j` only while still unloaded; once mounted, ChatConsoleInner owns the shortcut.
  useShortcut(
    activated ? null : 'mod+j',
    () => {
      setInitialOpen(true);
      setActivated(true);
    },
    { allowInInput: true, description: 'Open or close the chat console' },
  );

  // Intercept `thorp:chat` and `thorp:ask` fired before the drawer loads, then replay once mounted.
  useEffect(() => {
    if (activated) return;
    const onWake = (ev: Event) => {
      const cloned = ev instanceof CustomEvent
        ? new CustomEvent(ev.type, { detail: ev.detail })
        : new Event(ev.type);
      queuedEvents.current.push(cloned);
      setInitialOpen(true);
      setActivated(true);
    };
    window.addEventListener('thorp:chat', onWake);
    window.addEventListener('thorp:ask', onWake);
    return () => {
      window.removeEventListener('thorp:chat', onWake);
      window.removeEventListener('thorp:ask', onWake);
    };
  }, [activated]);

  if (activated) {
    return (
      <Suspense fallback={null}>
        <ChatConsoleInner initialOpen={initialOpen} initialEvents={queuedEvents.current} />
      </Suspense>
    );
  }

  return (
    <div className="console" role="complementary" aria-label="Chat">
      <button
        type="button"
        className="consolepill"
        onClick={() => {
          setInitialOpen(true);
          setActivated(true);
        }}
        aria-expanded={false}
        aria-controls="consolepanel"
        aria-keyshortcuts={hydrated ? jHint.ariaKeyshortcuts : undefined}
        title={`Open chat (${hydrated ? jHint.text : '⌘J'})`}
      >
        <i className="rose consolepill-sigil" aria-hidden="true" />
        <span>Chat</span>
      </button>
    </div>
  );
}

export default withErrorBoundary(ChatConsoleShell, 'ChatConsole');
