"use client";

/**
 * /tarot-pull — a free one-card tarot pull for anyone, no account needed.
 *
 * This is where Mapped's social videos send people ("do your own tarot pull
 * at mappedastrology.com"). Before the app launches, the rest of the tarot
 * feature sits behind sign-in, so this page is the pull a visitor can
 * actually reach. It ends on the Sunday email sign-up.
 *
 * The draw happens in the browser from the full 78-card deck, with the
 * meanings from lib/tarotMeanings (the app's own). Website only: parked out
 * of the app build (scripts/build-app.mjs), where the app's tarot is the pull.
 */

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import SubscribeForm from "@/components/newsletter/SubscribeForm";
import { ALL_CARDS, CARD_BACK_IMAGE, getCardImagePath, shuffleDeck, TAROT_REFLECTION_NOTE, type TarotCard } from "@/lib/tarot";
import { tarotMeanings } from "@/lib/tarotMeanings";

export default function TarotPullPage() {
  // Three cards dealt face down; the deck is shuffled on each new deal.
  const [deal, setDeal] = useState<TarotCard[]>(() => shuffleDeck(ALL_CARDS).slice(0, 3));
  const [picked, setPicked] = useState<number | null>(null);
  const card = picked === null ? null : deal[picked];
  const meaning = card ? tarotMeanings[card.id] : null;

  function again() {
    setDeal(shuffleDeck(ALL_CARDS).slice(0, 3));
    setPicked(null);
  }

  return (
    <main className="min-h-dvh" style={{ background: "#14110E", color: "#EDE6D6" }}>
      <header className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
        <Link href="/" className="text-[24px]" style={{ fontFamily: "var(--font-almanac)" }}><i>mapp</i><b style={{ fontFamily: "var(--font-body)" }}>ed.</b></Link>
        <nav className="flex gap-4 text-[14px]" style={{ color: "#c4b8a0" }}>
          <Link href="/blog">Weekly outlook</Link>
          <Link href="/glossary">Glossary</Link>
        </nav>
      </header>

      <section className="max-w-3xl mx-auto px-5 pt-8 pb-10 text-center">
        <p className="text-[11px] uppercase tracking-[0.24em]" style={{ color: "#c9a961", fontFamily: "var(--font-editorial)" }}>Free tarot pull</p>
        <h1 className="mt-3 text-[40px] sm:text-[52px] leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>
          {card ? card.name : "Pick the card you’re drawn to."}
        </h1>
        {!card && (
          <p className="mt-3 text-[17px] max-w-[30em] mx-auto" style={{ color: "#c4b8a0" }}>
            Think of a question or a part of your life you want to understand better. Then tap the card you feel pulled toward.
          </p>
        )}

        <div className="mt-8 flex justify-center items-center gap-3 sm:gap-6">
          {deal.map((c, i) => {
            const open = picked === i;
            const faded = picked !== null && !open;
            return (
              <button key={c.id + i} onClick={() => picked === null && setPicked(i)} disabled={picked !== null}
                aria-label={open ? c.name : `Card ${i + 1}, face down`}
                className="rounded-[12px] overflow-hidden transition-all duration-500"
                style={{ width: open ? 200 : 120, opacity: faded ? 0.25 : 1, transform: open ? "translateY(-6px)" : "none",
                  boxShadow: "0 16px 36px rgba(0,0,0,0.55)", border: "1px solid rgba(201,169,97,0.35)", cursor: picked === null ? "pointer" : "default" }}>
                <img src={open ? getCardImagePath(c.id) ?? CARD_BACK_IMAGE : CARD_BACK_IMAGE} alt={open ? c.name : ""} width={300} height={520} className="w-full h-auto block" />
              </button>
            );
          })}
        </div>

        {card && meaning && (
          <div className="mt-8 text-left max-w-[34em] mx-auto">
            {/* The meanings open with a sentence describing the Rider-Waite-Smith
                picture, and Mapped's deck has its own art, so that sentence is
                left out here. What follows is the meaning itself. */}
            <p className="text-[17px] leading-relaxed" style={{ color: "#e3d9c4" }}>{meaning.upright.replace(/^[^.]*\.\s*/, "")}</p>
            <p className="mt-5 rounded-2xl px-5 py-4 text-[17px]" style={{ background: "#221C16", fontFamily: "var(--font-display)" }}>{meaning.advice}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={again} className="rounded-full px-5 py-2.5 text-[15px]" style={{ border: "1px solid #c9a961", color: "#c9a961" }}>Pull again</button>
              <Link href="/glossary" className="rounded-full px-5 py-2.5 text-[15px]" style={{ color: "#c4b8a0" }}>Learn the basics of astrology</Link>
            </div>
            <p className="mt-6 text-[12px]" style={{ color: "#988b78" }}>{TAROT_REFLECTION_NOTE}</p>
          </div>
        )}
      </section>

      <section className="max-w-3xl mx-auto px-5 pb-16">
        <SubscribeForm tone="dark" source="tarot-pull" />
      </section>
    </main>
  );
}
