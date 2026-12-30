"use client";

import { useMemo, useState } from "react";
import { seededShuffle } from "@/lib/learn/seededShuffle";
import CardGame from "./CardGame";

type Pair = { cue: string; img?: string; alt?: string; match: string };

/** Match each meaning to its card. The game itself is in CardGame. */
export default function MatchBlock({ prompt, instructions, pairs }: { prompt: string; instructions?: string; pairs: Pair[] }) {
  const answer = useMemo(() => new Map(pairs.map((p) => [p.match, p.cue])), [pairs]);
  const targets = useMemo(() => pairs.map((p) => ({ name: p.cue, img: p.img, alt: p.alt })), [pairs]);

  // Mixed from the prompt, so the server and the browser agree (see SortBlock).
  const [meanings, setMeanings] = useState<string[]>(() => seededShuffle(pairs.map((p) => p.match), prompt));

  return <CardGame prompt={prompt} hint={instructions} targets={targets} items={meanings} answer={answer} showPlaced={false} onAgain={() => setMeanings((prev) => [...prev].reverse())} />;
}
