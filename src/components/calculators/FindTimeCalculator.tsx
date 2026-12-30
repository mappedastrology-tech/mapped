"use client";

import { useState } from "react";
import { TIME_WINDOWS, type TimeWindow } from "@/lib/birth-time";
import ChartTool from "./ChartTool";

export default function FindTimeCalculator({ intro }: { intro: React.ReactNode }) {
  const [around, setAround] = useState("");
  return (
    <ChartTool intro={intro} from="find-birth-time" button="Show my possible times" time="none"
      after={<fieldset><legend><label htmlFor="calc-around">Does anyone remember roughly when?</label></legend>
        <select id="calc-around" value={around} onChange={(e) => setAround(e.target.value)}>
          <option value="">Nobody knows</option>
          {(Object.keys(TIME_WINDOWS) as TimeWindow[]).map((w) => <option key={w} value={w}>{TIME_WINDOWS[w].label}, {TIME_WINDOWS[w].description.replace("–", " to ")}</option>)}
        </select></fieldset>}
      run={async (born) => {
        const [{ risingOn }, { default: Result }] = await Promise.all([import("@/lib/calculators/birthTime"), import("./FindTimeResult")]);
        const window = (around || null) as TimeWindow | null, all = risingOn(born, null), spans = risingOn(born, window);
        return function TimesShown(visit) { return <Result all={all} spans={spans} window={window} city={born.city} visit={visit} />; };
      }} />
  );
}
