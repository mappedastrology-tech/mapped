"use client";

import ChartTool from "./ChartTool";

export default function TransitCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <ChartTool intro={intro} from="transit-chart" button="Show my chart today" run={async (born) => {
      const [{ touchesFor }, { localDay }, { default: Result }] = await Promise.all([import("@/lib/calculators/chartToday"), import("@/lib/localDay"), import("./TransitResult")]);
      const day = localDay(), list = touchesFor(born, day);
      return function TransitShown(visit) { return <Result list={list} day={day} timed={!!born.birthTime} visit={visit} />; };
    }} />
  );
}
