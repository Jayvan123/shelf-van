import { useCallback, useEffect, useRef, useState } from 'react';

/** Pixels of slack before an edge counts as reached (avoids flicker from sub-pixel scroll values). */
const EDGE_TOLERANCE_PX = 10;

/**
 * Horizontal carousel scroll state shared by every book row.
 * `deps` should change when the row's content changes so arrows are recomputed.
 */
export function useCarousel<T extends HTMLElement = HTMLDivElement>(deps: unknown, step = 480) {
  const ref = useRef<T>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > EDGE_TOLERANCE_PX);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - EDGE_TOLERANCE_PX);
  }, []);

  // Recompute on content change and on resize (the old per-row setTimeout polling is gone:
  // the element's own scroll events already fire during smooth scrolling).
  useEffect(() => {
    update();
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [deps, update]);

  const scroll = useCallback(
    (direction: 'left' | 'right') => {
      ref.current?.scrollBy({ left: direction === 'left' ? -step : step, behavior: 'smooth' });
    },
    [step]
  );

  return { ref, canScrollLeft, canScrollRight, onScroll: update, scroll };
}
