"use client";

import ChartTool from "./ChartTool";

export default function MoonPhaseCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <ChartTool intro={intro} from="birth-moon-phase" button="Show my Moon" run={async (born) => {
      const [{ moonFor }, { default: Result }] = await Promise.all([import("@/lib/calculators/moonBirth"), import("./MoonPhaseResult")]);
      const moon = moonFor(born);
      return function MoonShown(visit) { return <Result moon={moon} timed={!!born.birthTime} visit={visit} />; };
    }} />
  );
}
