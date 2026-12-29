import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Trap Tab / Shift+Tab keyboard focus inside `containerRef` while `active` is true, and restore
 *  focus to the previously focused element when deactivated. */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  options: { autoFocus?: boolean; restoreFocus?: boolean } = {},
): void {
  const { autoFocus = true, restoreFocus = true } = options;

  useEffect(() => {
    if (!active) return;
    const prev = document.activeElement as HTMLElement | null;
    const root = containerRef.current;

    const getItems = (): HTMLElement[] => {
      if (!root) return [];
      return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
        if (el.hasAttribute('inert')) return false;
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && (el.offsetParent !== null || cs.position === 'fixed');
      });
    };

    if (autoFocus && root && !root.contains(document.activeElement)) {
      const items = getItems();
      (items[0] ?? root).focus?.();
    }

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Tab' || !root) return;
      const items = getItems();
      if (!items.length) {
        e.preventDefault();
        root.focus?.();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const cur = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!cur || cur === first || !root.contains(cur)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!cur || cur === last || !root.contains(cur)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      if (restoreFocus && prev && prev.isConnected) prev.focus?.();
    };
  }, [containerRef, active, autoFocus, restoreFocus]);
}
