"use client";

import ChartTool from "./ChartTool";

export default function SolarReturnCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <ChartTool intro={intro} from="solar-return" button="Show my birthday year" time="needed" run={async (born) => {
      const [{ yearChartFor, yearNow }, { default: Result }] = await Promise.all([import("@/lib/calculators/birthdayYear"), import("./SolarReturnResult")]);
      const year = yearNow(born.birthDate), now = yearChartFor(born, year)!, next = yearChartFor(born, year + 1)!;
      return function SolarReturnShown(visit) { return <Result now={now} next={next} born={born} visit={visit} />; };
    }} />
  );
}
