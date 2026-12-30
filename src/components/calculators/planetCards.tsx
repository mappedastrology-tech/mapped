/** The four opening cards after a chart, for the planets whose sign is known. */
import { BodyArt } from "@/components/chart/ChartSlices";
import { WAITING, WAITING_TITLE, type WaitingPlanet } from "@/lib/calculators/waitingCopy";
import type { WaitingCard } from "./WaitingInside";

export function planetCards(signs: Partial<Record<string, string>>): WaitingCard[] {
  return (["Venus", "Moon", "Sun", "Mars"] as WaitingPlanet[]).flatMap((p) => {
    const pair = signs[p] ? WAITING[p][signs[p]] : undefined;
    return pair ? [{ key: p, art: <BodyArt name={p} size={54} />, from: `Your ${p} in ${signs[p]}`, title: WAITING_TITLE[p], reads: pair[0], fades: pair[1] }] : [];
  });
}
