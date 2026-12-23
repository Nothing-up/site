import { useEffect, useRef, useState, type RefObject } from 'react';

/** The width a chart is shown at, for its viewBox. Drawn one unit to the pixel, an 11px label is 11px on a phone too;
 *  a fixed viewBox shrinks its words with the drawing. */
export function useDrawnWidth<T extends HTMLElement>(initial: number, min = 240): [RefObject<T | null>, number] {
  const box = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const seen = new ResizeObserver(([entry]) => setWidth(Math.max(min, Math.round(entry!.contentRect.width))));
    seen.observe(el);
    return () => seen.disconnect();
  }, [min]);
  return [box, width];
}
