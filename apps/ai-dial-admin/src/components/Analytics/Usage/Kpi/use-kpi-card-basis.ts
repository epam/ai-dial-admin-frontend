import { useEffect, useRef, useState } from 'react';

import { KPI_CARD_MIN_WIDTH } from '@/src/components/Analytics/Usage/constants';
import { KpiCardBasis } from '@/src/components/Analytics/Usage/models';

/**
 * Cards per row: all of them when the row is wide enough to hold them, and half the count rounded
 * up when it is not.
 *
 * Letting a pixel basis decide instead put the row on the bad counts — seven cards at a common
 * desktop width gave six and a stretched orphan. Measuring is what allows both answers: the width
 * that matters is the row's own, since these cards sit inside a page whose other widgets share it.
 * The gap subtracted here is `gap-3`, so the arithmetic has to follow that class if it changes.
 */
const CARD_GAP_REM = 0.75;
const CARD_GAP_PX = 12;

const getCardsPerRow = (count: number, rowWidth: number): number =>
  rowWidth >= count * KPI_CARD_MIN_WIDTH + (count - 1) * CARD_GAP_PX ? count : Math.ceil(count / 2);

const getCardBasis = (perRow: number): string => `calc((100% - ${(perRow - 1) * CARD_GAP_REM}rem) / ${perRow})`;

export const useKpiCardBasis = (count: number): KpiCardBasis => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState(0);

  useEffect(() => {
    const row = rowRef.current;

    if (!row || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(([entry]) => setRowWidth(entry.contentRect.width));
    observer.observe(row);

    return () => observer.disconnect();
  }, []);

  return { rowRef, cardBasis: getCardBasis(getCardsPerRow(count, rowWidth)) };
};
