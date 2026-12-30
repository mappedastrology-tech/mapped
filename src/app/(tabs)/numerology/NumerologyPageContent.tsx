"use client";

/**
 * Numerology: loads the birthday and the names behind the numbers, keeps them
 * in step with the account, and hands them to NumerologyReading, which draws
 * the page. Reached from the menu at /numerology.
 */

import ChartDidNotLoad from "@/components/ChartDidNotLoad";
import { chosenNameOf } from "@/lib/chosenName";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { fetchSetting, readSetting, saveSetting, clearSetting } from "@/lib/syncedSettings";
import NumerologyReading from "@/components/numerology/NumerologyReading";

const NAME_KEY = "mapped:numerology-fullname";
const MARRIED_KEY = "mapped:numerology-marriedname";

export default function NumerologyPageContent() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [chartFailed, setChartFailed] = useState(false);
  const [birthDate, setBirthDate] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("");
  /** The full birth name they saved here. Empty until they do: the account's name is often only a first name. */
  const [fullName, setFullName] = useState("");
  const [marriedName, setMarriedName] = useState("");
  const [now, setNow] = useState(() => new Date());
  const [userId, setUserId] = useState<string | null>(null);

  // The page shows today's number, so coming back to it on a new day starts that day.
  useEffect(() => {
    const check = () => setNow((was) => (was.toDateString() === new Date().toDateString() ? was : new Date()));
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);

  useEffect(() => {
    async function load() {
      let storedName = "";
      let storedMarried = "";
      try {
        storedName = localStorage.getItem(NAME_KEY) || "";
        storedMarried = localStorage.getItem(MARRIED_KEY) || "";
        // A switch the page no longer has. Left set, it gave one person other
        // numbers here than on their profile, with no way to change it back.
        localStorage.removeItem("mapped:numerology-system");
      } catch {
        /* ignore */
      }

      const { data: { session } } = await supabase.auth.getSession();
      let metaName = "";
      let date: string | null = null;

      if (session?.user) {
        setUserId(session.user.id);
        metaName =
          chosenNameOf(session.user) || "";
        const { data, error } = await supabase
          .from("charts")
          .select("name, birth_date")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) setChartFailed(true);
        if (data) {
          date = data.birth_date;
          if (!metaName && data.name) metaName = data.name;
        }
        // Account-synced numerology name wins over the local value / metadata.
        const acctName = await fetchSetting(session.user.id, "numerology-fullname");
        if (acctName) {
          storedName = acctName;
          try { localStorage.setItem(NAME_KEY, acctName); } catch { /* ignore */ }
        }
        // Removed on another device means removed here too.
        const married = await readSetting(session.user.id, "numerology-marriedname");
        if (married.known) {
          storedMarried = married.value ?? "";
          try {
            if (storedMarried) localStorage.setItem(MARRIED_KEY, storedMarried);
            else localStorage.removeItem(MARRIED_KEY);
          } catch { /* ignore */ }
        }
      }
      setMarriedName(storedMarried);

      if (!date) {
        try {
          const stored = sessionStorage.getItem("chartResult");
          if (stored) {
            const parsed = JSON.parse(stored);
            date = parsed.birthDate || null;
            if (!metaName && parsed.name) metaName = parsed.name;
          }
        } catch {
          /* ignore */
        }
      }

      setProfileName(metaName);
      setBirthDate(date);

      setFullName(storedName);
      setIsLoading(false);
    }
    load().catch(() => { setChartFailed(true); setIsLoading(false); });
  }, []);

  function saveName(name: string) {
    setFullName(name);
    try { localStorage.setItem(NAME_KEY, name); } catch { /* ignore */ }
    if (userId) saveSetting(userId, "numerology-fullname", name);
  }

  function saveMarriedName(name: string) {
    setMarriedName(name);
    try {
      if (name) localStorage.setItem(MARRIED_KEY, name);
      else localStorage.removeItem(MARRIED_KEY);
    } catch { /* ignore */ }
    if (!userId) return;
    if (name) saveSetting(userId, "numerology-marriedname", name);
    else clearSetting(userId, "numerology-marriedname");
  }

  // ── Gated states ────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div
          className="w-6 h-6 border-2 rounded-full animate-spin"
          style={{ borderColor: "rgba(201,169,97,0.3)", borderTopColor: "var(--brass)" }}
          role="status"
          aria-label="Loading"
        />
      </main>
    );
  }

  if (!birthDate && chartFailed) return <ChartDidNotLoad />;

  if (!birthDate) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <p className="text-lg mb-6" style={{ color: "var(--foreground-secondary)" }}>
          Numerology starts with your birthday. Add yours to see your numbers.
        </p>
        <button
          onClick={() => router.push("/chart/new")}
          className="px-8 py-3 rounded-full font-semibold text-sm tracking-wide active:scale-[0.98] transition-all"
          style={{ backgroundColor: "var(--brass)", color: "#1D1813" }}
        >
          Add my birthday
        </button>
      </main>
    );
  }

  return (
    <NumerologyReading
      birthDate={birthDate}
      firstName={(profileName || fullName).trim().split(/\s+/)[0] || ""}
      suggestedName={profileName}
      fullName={fullName}
      marriedName={marriedName}
      system="pythagorean"
      now={now}
      onSaveName={saveName}
      onSaveMarriedName={saveMarriedName}
    />
  );
}
