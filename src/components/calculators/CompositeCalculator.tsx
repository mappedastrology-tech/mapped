"use client";

import PairTool from "./PairTool";

export default function CompositeCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <PairTool intro={intro} from="composite-chart" button="Blend our charts" run={async (you, them, name) => {
      const [{ blendFor }, { default: Result }] = await Promise.all([import("@/lib/calculators/pair"), import("./CompositeResult")]);
      const blend = blendFor(you, them);
      return function CompositeShown(visit) { return <Result blend={blend} name={name} visit={visit} />; };
    }} />
  );
}
