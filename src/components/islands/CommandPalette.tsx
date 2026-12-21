// Lightweight lazy shell for the command palette (mounted on every page via Layout.astro).
// Until the user presses ⌘K / Ctrl+K or dispatches `thorp:palette`, none of the ~136 KB of palette
// destinations, field map, faction registry, museum, or groupings data is downloaded or parsed.

import { lazy, Suspense, useEffect, useState } from 'react';
import { useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
import { withErrorBoundary } from '@/components/IslandErrorBoundary';

const CommandPaletteInner = lazy(() => import('../palette/CommandPaletteInner'));

function CommandPaletteShell() {
  const [activated, setActivated] = useState(false);

  // Intercept `mod+k` only while still unloaded; once mounted, CommandPaletteInner owns the shortcut.
  useShortcut(
    activated ? null : 'mod+k',
    () => setActivated(true),
    { allowInInput: true, description: 'Open the command palette' },
  );

  // Intercept `thorp:palette` fired before the inner chunk loads.
  useEffect(() => {
    if (activated) return;
    const onAsk = (): void => setActivated(true);
    window.addEventListener('thorp:palette', onAsk);
    return () => window.removeEventListener('thorp:palette', onAsk);
  }, [activated]);

  // Keep the header's ⌘K button showing this platform's shortcut text.
  const kHint = useShortcutHint('mod+k');
  useEffect(() => {
    const btn = document.getElementById('palettebtn');
    if (!btn || !kHint.text) return;
    const key = btn.querySelector('.key');
    if (key) key.textContent = kHint.text;
    btn.title = `go to a page (${kHint.text})`;
    if (kHint.ariaKeyshortcuts) btn.setAttribute('aria-keyshortcuts', kHint.ariaKeyshortcuts);
  }, [kHint.text, kHint.ariaKeyshortcuts]);

  if (!activated) return null;

  return (
    <Suspense fallback={null}>
      <CommandPaletteInner initialOpen />
    </Suspense>
  );
}

export default withErrorBoundary(CommandPaletteShell, 'Command palette');
