/**
 * The free calculators' short addresses, as said and shown in the videos.
 * People type them by hand, so capitals, spaces and dashes all have to work.
 * "/human-design" itself is the signed-in app page and is left alone.
 */
export const CALCULATOR_ADDRESSES = ["/birth-chart", "/humandesign", "/lifepath", "/zodiac",
  "/chinese-zodiac", "/compatibility-chart", "/composite-chart", "/vedic-birth-chart", "/solar-return", "/transit-chart", "/astrocartography", "/numerology-chart", "/birth-moon-phase", "/find-birth-time"] as const;

/** Where a mistyped address should go, or null when it isn't one of ours. */
export function calculatorAddressFor(pathname: string): string | null {
  let p = pathname;
  try { p = decodeURIComponent(pathname); } catch { /* use it as typed */ }
  const plain = "/" + p.toLowerCase().replace(/[^a-z]/g, "");
  const hit = CALCULATOR_ADDRESSES.find((a) => a.replace(/-/g, "") === plain);
  return hit && hit !== pathname ? hit : null;
}
