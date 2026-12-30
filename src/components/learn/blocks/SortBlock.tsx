"use client";

import { useMemo, useState } from "react";
import { seededShuffle } from "@/lib/learn/seededShuffle";
import CardGame from "./CardGame";

type Group = { name: string; accent?: string; img?: string; items: string[] };

/** Fisher-Yates. Only ever called from a tap, never during render. */
function shuffle(items: readonly string[]): string[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Sort words into their groups. The game itself is in CardGame. */
export default function SortBlock({ prompt, instructions, groups }: { prompt: string; instructions?: string; groups: Group[] }) {
  const answer = useMemo(() => new Map(groups.flatMap((g) => g.items.map((it) => [it, g.name] as const))), [groups]);

  // The first order comes from the prompt, not Math.random(): this runs on the
  // server and again in the browser, and two different orders made React throw
  // the lesson away and draw it twice. Playing again is a tap, so that can mix.
  const [items, setItems] = useState<string[]>(() => seededShuffle(groups.flatMap((g) => g.items), prompt));

  return <CardGame prompt={prompt} hint={instructions} targets={groups} items={items} answer={answer} showPlaced onAgain={() => setItems((prev) => shuffle(prev))} />;
}
