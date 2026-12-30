"use client";

/** The app's own chart wheel, for the free birth chart and the page's example. */
import ChartSlices from "@/components/chart/ChartSlices";
import type { BirthChart } from "@/lib/calculators/birthChart";

export default function BirthChartWheel({ chart, someoneElse = false, instead = () => null }: { chart: BirthChart; someoneElse?: boolean; /** Under each planet’s short reading. */ instead?: (name: string) => React.ReactNode }) {
  return <ChartSlices planets={chart.planets} houses={chart.houses} ascendant={chart.ascendant} aspects={chart.aspects} either={chart.either} someoneElse={someoneElse} instead={instead} />;
}
