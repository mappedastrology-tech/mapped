"use client";

/**
 * PersonalDayCard — today's numerology personal day number, shown on a
 * laptop under the reading on Today (Taylor picked it for that spot on
 * Dec 16 2026, over a journal question, because the journal is already
 * the day's check-in).
 *
 * It reads the signed-in person's birth date from their newest chart and
 * works the cycle out the same way lib/numerology.ts does (single digits,
 * no master numbers): personal year = birth month + birth day + this year,
 * personal month = year + this month, personal day = month + today. The
 * meaning is the app's own PERSONAL_DAY_APP text. Until a birth date loads
 * it renders nothing.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { personalCycles } from "@/lib/personalDay";
import { getApplication } from "@/lib/numerologyApplications";

export default function PersonalDayCard({ className = "" }: { className?: string }) {
  const [cycles, setCycles] = useState<{ year: number; month: number; day: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const user = session?.user;
        if (!user) return;
        const { data: row } = await supabase
          .from("charts")
          .select("birth_date")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (cancelled || !row?.birth_date) return;
        setCycles(personalCycles(String(row.birth_date), new Date()));
      } catch { /* no number today rather than a wrong one */ }
    })();
    return () => { cancelled = true; };
  }, []);

  if (!cycles) return null;

  const meaning = getApplication("personalDay", cycles.day);
  // The first sentence is the day's headline; the rest reads under it.
  const cut = meaning.search(/[.!?]\s/);
  const lead = cut === -1 ? meaning : meaning.slice(0, cut + 1);
  const rest = cut === -1 ? "" : meaning.slice(cut + 2).trim();

  return (
    <section
      aria-label="Your personal day number"
      className={`desk-number relative overflow-hidden items-center gap-9 rounded-[22px] px-10 py-8 ${className}`}
    >
      <div aria-hidden="true" className="desk-number-numeral shrink-0">
        {cycles.day}
      </div>
      <div className="relative flex-1 min-w-0">
        <p className="desk-number-eyebrow">Your personal day number</p>
        <h3 className="desk-number-lead">{lead}</h3>
        {rest && <p className="desk-number-body">{rest}</p>}
        <p className="desk-number-foot">
          Personal year {cycles.year} · personal month {cycles.month}
          <Link href="/numerology" className="desk-number-link">
            See your numbers <span aria-hidden="true">&rarr;</span>
          </Link>
        </p>
      </div>
    </section>
  );
}
