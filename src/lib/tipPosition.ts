/**
 * Where a floating tip goes, given the element it explains.
 *
 * InfoTip used to decide "show above" near the bottom of the screen and then
 * never move the tip up — it set `top` to the button's top edge and left the
 * tip hanging down from there, off the screen and under the tab bar. This
 * returns a final top/left, already moved, from the tip's measured height.
 */

export interface TipPlacement { top: number; left: number; width: number; above: boolean }

export function placeTip(
  anchor: { top: number; bottom: number; left: number; width: number },
  tipHeight: number,
  viewport: { width: number; height: number },
  opts: { preferredWidth?: number; margin?: number; gap?: number; bottomInset?: number } = {},
): TipPlacement {
  const margin = opts.margin ?? 8;
  const gap = opts.gap ?? 6;
  // Space the tab bar (and the home indicator) takes at the bottom.
  const bottomInset = opts.bottomInset ?? 0;
  const width = Math.min(opts.preferredWidth ?? 280, viewport.width - margin * 2);

  let left = anchor.left + anchor.width / 2 - width / 2;
  left = Math.max(margin, Math.min(left, viewport.width - width - margin));

  const usableBottom = viewport.height - bottomInset - margin;
  const below = anchor.bottom + gap;
  const fitsBelow = below + tipHeight <= usableBottom;
  const aboveTop = anchor.top - gap - tipHeight;
  // Below when it fits; otherwise above when that fits; otherwise whichever
  // side has more room, clamped so the tip stays on screen.
  let above = !fitsBelow && aboveTop >= margin;
  if (!fitsBelow && !above) above = anchor.top > usableBottom - anchor.bottom;
  let top = above ? aboveTop : below;
  top = Math.max(margin, Math.min(top, usableBottom - tipHeight));
  return { top, left, width, above };
}
