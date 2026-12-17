// Pure placement math for the glossary tooltip: above the term when there is room, otherwise below, always clamped inside the viewport.

/** A rectangle in viewport coordinates. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where to put the tooltip, in viewport coordinates. */
export interface Placement {
  /** Tooltip left edge. */
  left: number;
  /** Tooltip top edge. */
  top: number;
  /** "top" when the tooltip sits above the term, "bottom" when it had to flip below. */
  side: "top" | "bottom";
  /** Horizontal offset of the arrow from the tooltip's left edge, kept inside the tooltip. */
  arrowX: number;
}

/**
 * Computes the tooltip position.
 *
 * @param term - Bounding box of the term (viewport coordinates).
 * @param tip - Size of the tooltip.
 * @param viewport - Visible width and height.
 * @param gap - Distance between the term and the tooltip.
 * @param margin - Minimum distance to the viewport edges.
 * @returns The placement; the tooltip is above the term unless it would leave the top of the viewport and fits below.
 */
export function PlaceTooltip(term: Box, tip: { width: number; height: number }, viewport: { width: number; height: number }, gap = 8, margin = 8): Placement {
  const center = term.left + term.width / 2;
  const maxLeft = Math.max(margin, viewport.width - margin - tip.width);
  const left = Math.min(Math.max(center - tip.width / 2, margin), maxLeft);
  const above = term.top - gap - tip.height;
  const below = term.top + term.height + gap;
  const fitsAbove = above >= margin;
  const fitsBelow = below + tip.height <= viewport.height - margin;
  const side = fitsAbove || !fitsBelow ? "top" : "bottom";
  const arrowX = Math.min(Math.max(center - left, 14), Math.max(14, tip.width - 14));
  return { left, top: side === "top" ? above : below, side, arrowX };
}
