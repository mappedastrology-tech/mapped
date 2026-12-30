/** The free numerology chart (/numerology-chart): the five main numbers, from a full name and a birthday. */
import { computeNumerology } from "@/lib/numerology";
import { canReadName, corePositions, deepPositions, nameWorking, type CoreId } from "@/lib/numerologyPage";

export { canReadName };
export interface NameChart { numbers: Record<CoreId, number>; working: { expression: string; soulUrge: string; personality: string }; more: number }

export function nameChartFor(fullName: string, birthDate: string): NameChart | null {
  const p = computeNumerology(fullName, birthDate);
  if (!p || !canReadName(fullName)) return null;
  const numbers = Object.fromEntries((["lifePath", "expression", "soulUrge", "personality", "birthday"] as const).map((id) => [id, p[id].value])) as Record<CoreId, number>;
  // A name with no vowels, or no consonants, has no number there.
  corePositions(p, true);
  return { numbers, working: { expression: nameWorking(fullName, "expression"), soulUrge: nameWorking(fullName, "soulUrge"), personality: nameWorking(fullName, "personality") }, more: deepPositions(p).length };
}
