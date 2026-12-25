/**
 * Two kinds of picture land on the lesson cards. Tarot cards fill their frame,
 * and so do the sign animals, which sit in the middle of a tall sheet. The
 * rest (lotuses, stones, teacups) are cutouts, shown whole on the paper.
 */
export const fillsCard = (img: string): boolean => img.includes("/tarot/") || img.includes("/zodiac-");
