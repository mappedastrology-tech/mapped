/**
 * Spread layout — where each card of a tarot/oracle spread sits on screen.
 *
 * The spreads in tarot.ts carry x/y percentages, and the spread view used to
 * place fixed 74px cards at those percentages of whatever width it had. At a
 * 390px phone that broke the bigger spreads: the Celtic Cross's right-hand
 * column of four overlapped itself by ~30px with labels printed over cards,
 * the Challenge card was not crossed over the Present card at all, The
 * Cross's "What Crosses You" sat on top of "The Heart", and the Horseshoe's
 * two top labels ran together ("Hidden InfluencesThe Obstacle").
 *
 * So each spread gets a small grid here instead: every card has a column
 * (centre, in card widths) and a row, and the card width is chosen so the
 * whole grid fits the container. Rows are a card plus room for a two-line
 * label, so a label can never sit on a card. The Celtic Cross's Challenge is
 * the one deliberate overlap: it is turned sideways across the Present card,
 * as the spread is traditionally laid, and sits low on it so the top of the
 * Present card stays clear to tap.
 *
 * Everything here is plain arithmetic so it can be tested without a browser
 * (tests/spreadLayout.test.ts checks no two rects collide at 390px).
 */

export interface Rect { x: number; y: number; w: number; h: number }

export interface LaidOutCard {
  /** Index into the spread's positions. */
  index: number;
  /** The card's visual box (for a rotated card, the box AFTER rotation). */
  rect: Rect;
  /** True when the card is turned 90° (the Celtic Cross's Challenge). */
  rotated: boolean;
  /** Where its position label goes. */
  label: Rect;
  /** Max lines the label may wrap to. */
  labelLines: number;
  /** Index of the card this one crosses, if any. */
  crosses?: number;
}

export interface SpreadLayout {
  width: number;
  height: number;
  /** Unrotated card size. */
  cardW: number;
  cardH: number;
  cards: LaidOutCard[];
}

/** A card slot: centre column in card widths, row index (fractions allowed). */
interface Slot { col: number; row: number; crosses?: number }

const CARD_RATIO = 1.6;
const LABEL_LINE = 13;          // px per label line (10px text)
const LABEL_GAP = 4;            // px between a card and its label
const ROW_GAP = 10;             // px between one row's label and the next card
const MAX_CARD_W = 84;
const MIN_CARD_W = 44;

/**
 * Column positions are card CENTRES in units of one card width. Neighbouring
 * columns are 1.25 apart (a quarter-card gap). Around the Celtic Cross's
 * Present card they are 1.45 apart, because the sideways Challenge card is
 * 1.6 wide and must clear the cards either side of it.
 */
const LAYOUTS: Record<string, Slot[]> = {
  single: [{ col: 0.5, row: 0 }],
  "three-card": [{ col: 0.5, row: 0 }, { col: 1.75, row: 0 }, { col: 3, row: 0 }],
  "yes-no": [{ col: 0.5, row: 0 }, { col: 1.75, row: 0 }, { col: 3, row: 0 }],
  // Heart, What Crosses You, Past, Future, Advice — a plus sign with the
  // challenge above the heart rather than on top of it.
  "five-card-cross": [
    { col: 1.75, row: 1 },
    { col: 1.75, row: 0 },
    { col: 0.5, row: 1 },
    { col: 3, row: 1 },
    { col: 1.75, row: 2 },
  ],
  // You, Them, The Connection, Your Challenge, Their Challenge, The Outcome.
  relationship: [
    { col: 0.5, row: 0 },
    { col: 3, row: 0 },
    { col: 1.75, row: 0.5 },
    { col: 0.5, row: 1 },
    { col: 3, row: 1 },
    { col: 1.75, row: 1.5 },
  ],
  // An arch: Past and Present up the left, Hidden and Obstacle across the
  // top, External and Advice down the right, Outcome at the foot.
  horseshoe: [
    { col: 0.5, row: 2 },
    { col: 0.5, row: 1 },
    { col: 1.75, row: 0 },
    { col: 3, row: 0 },
    { col: 4.25, row: 1 },
    { col: 4.25, row: 2 },
    { col: 2.375, row: 2 },
  ],
  // Present, Challenge (crossing it), Root, Recent Past, Crown, Near Future,
  // then the staff bottom to top: Attitude, External, Hopes & Fears, Outcome.
  "celtic-cross": [
    { col: 1.95, row: 1.5 },
    { col: 1.95, row: 1.5, crosses: 0 },
    { col: 1.95, row: 2.5 },
    { col: 0.5, row: 1.5 },
    { col: 1.95, row: 0.5 },
    { col: 3.4, row: 1.5 },
    { col: 4.75, row: 3 },
    { col: 4.75, row: 2 },
    { col: 4.75, row: 1 },
    { col: 4.75, row: 0 },
  ],
};

/** A plain wrapping grid for any spread without a hand-made layout. */
function fallbackSlots(count: number): Slot[] {
  const perRow = Math.min(count, 3);
  return Array.from({ length: count }, (_, i) => ({ col: 0.5 + (i % perRow) * 1.25, row: Math.floor(i / perRow) }));
}

export function hasCustomLayout(spreadId: string): boolean {
  return spreadId in LAYOUTS;
}

/**
 * Lay a spread out inside `containerWidth` pixels.
 *
 * The card width is the largest that fits (capped at MAX_CARD_W) and the
 * grid is centred horizontally. The returned height is what the container
 * must be for everything, labels included, to show.
 */
export function layoutSpread(spreadId: string, cardCount: number, containerWidth: number): SpreadLayout {
  const custom = LAYOUTS[spreadId];
  const slots = custom && custom.length === cardCount ? custom : fallbackSlots(cardCount);

  // Extent of the grid in card widths, counting a crossing card's extra
  // sideways reach (it is CARD_RATIO wide once turned).
  let minX = Infinity;
  let maxX = -Infinity;
  for (const s of slots) {
    const half = s.crosses !== undefined ? CARD_RATIO / 2 : 0.5;
    minX = Math.min(minX, s.col - half);
    maxX = Math.max(maxX, s.col + half);
  }
  const unitsWide = maxX - minX;
  const cardW = Math.max(MIN_CARD_W, Math.min(MAX_CARD_W, Math.floor(containerWidth / unitsWide)));
  const cardH = Math.round(cardW * CARD_RATIO);
  const labelLines = 2;
  const labelH = labelLines * LABEL_LINE;
  const rowPitch = cardH + LABEL_GAP + labelH + ROW_GAP;
  const gridW = unitsWide * cardW;
  const offsetX = Math.max(0, (containerWidth - gridW) / 2) - minX * cardW;

  const cards: LaidOutCard[] = slots.map((s, index) => {
    const cx = offsetX + s.col * cardW;
    const top = s.row * rowPitch;
    if (s.crosses !== undefined) {
      // Turned sideways and sat on the LOWER part of the card it crosses, so
      // the top of that card stays visible and tappable. Its bottom edge
      // lines up with the crossed card's bottom edge.
      const w = cardH;
      const h = cardW;
      const rect = { x: cx - w / 2, y: top + cardH - h, w, h };
      // Its label is the second line under the crossed card's (which is
      // kept to one line to make room).
      const label = { x: cx - cardW / 2, y: top + cardH + LABEL_GAP + LABEL_LINE, w: cardW, h: LABEL_LINE };
      return { index, rect, rotated: true, label, labelLines: 1, crosses: s.crosses };
    }
    const crossed = slots.some((o) => o.crosses === index);
    const rect = { x: cx - cardW / 2, y: top, w: cardW, h: cardH };
    const label = { x: rect.x, y: top + cardH + LABEL_GAP, w: cardW, h: crossed ? LABEL_LINE : labelH };
    return { index, rect, rotated: false, label, labelLines: crossed ? 1 : labelLines };
  });

  const height = Math.max(...cards.map((c) => Math.max(c.rect.y + c.rect.h, c.label.y + c.label.h)));
  return { width: containerWidth, height: Math.ceil(height), cardW, cardH, cards };
}

/** Whether two rects overlap (touching edges do not count). */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
