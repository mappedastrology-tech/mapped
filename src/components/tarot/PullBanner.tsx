"use client";
/**
 * The banner at the top of Tarot that offers a special pull when one comes
 * round: a full or new moon, a solstice or equinox, an eclipse, the person's
 * birthday, New Year, or the monthly pull. It says what the pull is for and
 * what each card will mean, then names the next one coming up.
 */
import { useMemo } from "react";
import { bannerPull, isSouthern, type Birthday, type SkySource, type SpecialPull } from "@/lib/tarotSpecialDays";
import { dayKeyToDate } from "@/lib/tarotJournal";
import type { JournalReading } from "@/lib/tarotJournal";
import { CARD_BACK_IMAGE } from "@/lib/tarot";
import { APP_SKY } from "./skySource";
import { useJournal } from "./journalStore";
import { ReadingsStyle, kindArt, startLabel } from "./readingsUi";

export interface PullBannerProps {
  userId: string | null;
  demo?: JournalReading[];
  today?: Date;
  birthday?: Birthday | null;
  sky?: SkySource;
  onStart: (pull: SpecialPull) => void;
  /** True when this plan doesn't include this pull. */
  locked?: (pull: SpecialPull) => boolean;
}

function capsWhen(p: SpecialPull & { when: string }): string {
  const date = dayKeyToDate(p.key).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (p.when === "today" || p.when === "tomorrow" || p.when === "yesterday") return `${p.when[0].toUpperCase()}${p.when.slice(1)}, ${date}`;
  return date;
}

export default function PullBanner({ userId, demo, today: todayProp, birthday, sky = APP_SKY, onStart, locked }: PullBannerProps) {
  const { readings } = useJournal(userId, demo);
  const today = useMemo(() => todayProp ?? new Date(), [todayProp]);
  const southern = useMemo(() => isSouthern(), []);
  const b = useMemo(() => {
    try { return bannerPull(today, sky, readings, { birthday, southern }); } catch { return { now: null, next: null }; }
  }, [today, sky, readings, birthday, southern]);
  const shown = b.now ?? b.next;
  if (!shown) return null;
  const art = kindArt(shown.kind);
  const isNow = !!b.now;
  return (
    <div className="rj" style={{ margin: "0 0 14px" }}>
      <ReadingsStyle />
      <div className="rj-banner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={art ? "orb" : "orb card"} src={art ?? CARD_BACK_IMAGE} alt="" />
        <div style={{ minWidth: 0 }}>
          <p className="rj-caps">{isNow ? capsWhen(shown) : `Coming up ${shown.when}`}</p>
          <h2>{shown.pullName}</h2>
          <p>{shown.purpose}</p>
          <div className="pos" aria-label="What each card is for">
            {shown.positions.map((pos) => <span key={pos.name}>{pos.name}</span>)}
          </div>
          {isNow && (
            <>
              <button type="button" className="rj-btn" onClick={() => onStart(shown)}>{startLabel(shown)}</button>
              {locked?.(shown) && <p style={{ marginTop: 6, fontSize: 12 }}>Included with Mapped+.</p>}
            </>
          )}
        </div>
      </div>
      {isNow && b.next && (
        <p className="rj-meta" style={{ margin: "8px 0 0 4px" }}>Coming up next: {b.next.pullName.replace(/^Your /, "your ")} {b.next.when}.</p>
      )}
    </div>
  );
}
