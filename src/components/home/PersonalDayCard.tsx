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

  return (
    <section
      aria-label="Your personal day number"
      className={`desk-number items-center flex-wrap gap-x-7 gap-y-4 rounded-[20px] px-7 py-6 ${className}`}
    >
      <div
        aria-hidden="true"
        className="shrink-0 w-[92px] h-[92px] rounded-full flex items-center justify-center desk-number-ring"
        style={{ fontFamily: "var(--font-serif)", fontSize: 58, lineHeight: 1 }}
      >
        {cycles.day}
      </div>
      <div className="flex-1 min-w-[280px]">
        <p className="text-[12px] tracking-[0.12em] uppercase font-bold mb-2" style={{ color: "var(--brass)", fontFamily: "var(--font-ui)" }}>
          Your personal day number: {cycles.day}
        </p>
        <p className="text-[16px] leading-[1.6]" style={{ color: "var(--foreground)", fontFamily: "var(--font-ui)" }}>
          {getApplication("personalDay", cycles.day)}
        </p>
        <p className="text-[14px] mt-2" style={{ color: "var(--foreground-secondary)", fontFamily: "var(--font-ui)" }}>
          Personal year {cycles.year} · personal month {cycles.month}
        </p>
      </div>
      <Link
        href="/numerology"
        className="desk-cta-2 shrink-0 min-h-[48px] px-6 rounded-full flex items-center text-[15px] font-semibold"
        style={{ fontFamily: "var(--font-ui)" }}
      >
        See your numbers <span aria-hidden="true" className="ml-1.5">&rarr;</span>
      </Link>
    </section>
  );
}
