export interface OverflowEdges {
  /** Entries lie hidden before the visible part. */
  hasStart: boolean;
  /** Entries lie hidden after the visible part. */
  hasEnd: boolean;
}

/** Distance below which a hidden rest is not worth a hint (sub-pixel rounding of the scroll position). */
const TOLERANCE = 2;

/**
 * Tells on which sides a horizontally scrolling box still has content out of sight.
 * @param scrollLeft Distance scrolled from the left edge (counted from the start, also for right-to-left).
 * @param clientWidth Width of the visible part.
 * @param scrollWidth Width of the whole content.
 * @returns The sides with hidden content; none when everything fits.
 */
export const getOverflowEdges = (
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number
): OverflowEdges => {
  const position = Math.abs(scrollLeft);
  const hidden = scrollWidth - clientWidth;

  if (hidden <= TOLERANCE) {
    return { hasStart: false, hasEnd: false };
  }

  return {
    hasStart: position > TOLERANCE,
    hasEnd: position < hidden - TOLERANCE,
  };
};
