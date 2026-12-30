"use client";

import ChartTool from "./ChartTool";

export default function VedicCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <ChartTool intro={intro} from="vedic-birth-chart" button="Draw my Vedic chart" run={async (born) => {
      const [{ vedicFor }, { default: Result }] = await Promise.all([import("@/lib/calculators/vedic"), import("./VedicResult")]);
      const chart = vedicFor(born)!;
      return function VedicShown(visit) { return <Result chart={chart} visit={visit} />; };
    }} />
  );
}
