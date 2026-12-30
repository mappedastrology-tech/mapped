"use client";

import PairTool from "./PairTool";

export default function CompatibilityCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <PairTool intro={intro} from="compatibility-chart" button="Compare our charts" run={async (you, them, name, relation) => {
      const [{ connectionFor }, { default: Result }] = await Promise.all([import("@/lib/calculators/pair"), import("./CompatibilityResult")]);
      const reading = connectionFor(you, them, name, relation);
      return function CompatibilityShown(visit) { return <Result reading={reading} name={name} relation={relation} visit={visit} />; };
    }} />
  );
}
