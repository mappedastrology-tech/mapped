"use client";

import ChartTool from "./ChartTool";

export default function PlacesCalculator({ intro }: { intro: React.ReactNode }) {
  return (
    <ChartTool intro={intro} from="astrocartography" button="Draw my lines" time="needed" run={async (born) => {
      const [{ placesFor }, { default: Result }] = await Promise.all([import("@/lib/calculators/places"), import("./PlacesResult")]);
      const places = placesFor(born)!;
      return function PlacesShown(visit) { return <Result places={places} born={born} visit={visit} />; };
    }} />
  );
}
