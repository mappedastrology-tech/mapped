"use client";

// Birth data form — collects name, birthday, birth time, and birth city.
// Optional "Save my chart" checkbox reveals email/password fields to create
// an account and save in one step.

import { Suspense, useState, useEffect } from "react";
import { localDay } from "@/lib/localDay";
import { useRouter, useSearchParams } from "next/navigation";
import CitySearch, { LocationResult } from "@/components/CitySearch";
import { supabase } from "@/lib/supabase";
import { OTHER_CHART_KEY, saveChartIfNone, updateChart } from "@/lib/saveChart";
import { loadChartSystemPreference } from "@/lib/chartSystemSync";
import { chartSystemFromRow, type ChartSystem } from "@/lib/astro/vedic/system";
import { goBack } from "@/lib/goBack";
import PasswordInput from "@/components/PasswordInput";
import { signupAgeError } from "@/lib/age";
import ChartDidNotLoad from "@/components/ChartDidNotLoad";
import { invalidateProfile } from "@/lib/profileCache";

export default function NewChartWrapper() {
  return (
    <Suspense fallback={
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    }>
      <NewChart />
    </Suspense>
  );
}

function NewChart() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEdit = searchParams.get("edit") === "true";
  const [editLoaded, setEditLoaded] = useState(false);
  // Editing waits for the saved details. Without them the form was blank, and
  // saving it would have replaced a chart nobody could see.
  const [editState, setEditState] = useState<"loading" | "ready" | "failed">(isEdit ? "loading" : "ready");
  /** What the chart being edited was saved with, so an edit changes only what they changed. */
  const [saved, setSaved] = useState<{ lat: number; lon: number; timezone: string | null; time: string | null } | null>(null);
  // Signed in already: the chart is saved to their account, with nothing to tick.
  const [me, setMe] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getSession().then(({ data: { session } }) => setMe(session?.user?.id ?? null)).catch(() => {}); }, []);

  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  // Starts empty. It used to open on noon, and anyone who left it there got a
  // noon rising sign as fact.
  const [birthTime, setBirthTime] = useState("");
  const [unknownTime, setUnknownTime] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [location, setLocation] = useState<LocationResult | null>(null);

  // Pre-fill form with existing chart data when editing
  useEffect(() => {
    if (!isEdit || editLoaded) return;
    setEditLoaded(true);

    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) { setEditState("ready"); return; }

        const { data, error: loadError } = await supabase
          .from("charts")
          .select("name, birth_date, birth_time, unknown_time, city_name, latitude, longitude, timezone")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (loadError) { setEditState("failed"); return; }
        if (!data) { setEditState("ready"); return; }

        // Keep the user's chart system when they edit their birth details —
        // otherwise re-saving would silently flip a Vedic chart back to Western.
        const sys = chartSystemFromRow(await loadChartSystemPreference(session.user.id));
        setZodiacSystem(sys.zodiacSystem);
        setAyanamsa(sys.ayanamsa);
        setSavedSystem(sys);

        setName(data.name || "");
        setBirthDate(data.birth_date || "");
        // An unknown time is stored as a noon placeholder; don't show it as theirs.
        setBirthTime(data.unknown_time ? "" : String(data.birth_time || "").slice(0, 5));
        setUnknownTime(data.unknown_time || false);
        if (data.city_name && data.latitude != null && data.longitude != null) {
          setCityQuery(data.city_name);
          setLocation({
            display_name: data.city_name,
            lat: String(data.latitude),
            lon: String(data.longitude),
          });
          setSaved({ lat: Number(data.latitude), lon: Number(data.longitude), timezone: data.timezone ?? null, time: data.unknown_time ? null : String(data.birth_time || "").slice(0, 5) });
        }
        setEditState("ready");
      } catch { setEditState("failed"); }
    })();
  }, [isEdit, editLoaded]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Save / account fields
  // Zodiac system preference
  const [zodiacSystem, setZodiacSystem] = useState<"tropical" | "sidereal">("tropical");
  const [ayanamsa, setAyanamsa] = useState<"lahiri" | "krishnamurti" | "raman">("lahiri");
  // House system and node type aren't on this form (they're set in Account);
  // when editing, carry the saved ones through so the edit keeps them.
  const [savedSystem, setSavedSystem] = useState<ChartSystem | null>(null);

  // Save / account fields
  const [wantsSave, setWantsSave] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hasAccount, setHasAccount] = useState(false);

  function handleUnknownTimeToggle() {
    setUnknownTime(!unknownTime);
    if (!unknownTime) setBirthTime("");
  }

  const baseValid = name.trim() && birthDate >= "1800-01-01" && birthDate <= localDay() && (birthTime || unknownTime) && location;
  const saveValid = !wantsSave || !!me || (email.trim() && password.length >= 6);
  const isValid = baseValid && saveValid;
  /** What the form still needs, said under the button once they've started. */
  const needs = [
    !name.trim() && "a name", !birthDate && "a birth date", !(birthTime || unknownTime) && "a birth time, or a tick to say you don't know it", !location && "a birth city picked from the list",
    wantsSave && !me && !email.trim() && "an email", wantsSave && !me && password.length < 6 && "a password",
  ].filter(Boolean) as string[];
  const started = !!(name.trim() || birthDate || birthTime || cityQuery);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;

    // This makes an account from "my chart", so its birth date is theirs.
    const ageProblem = wantsSave && !hasAccount && !me ? signupAgeError(birthDate) : null;
    if (ageProblem) {
      setError(ageProblem);
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      // Step 1: Calculate the chart
      const samePlace = saved && parseFloat(location!.lat) === saved.lat && parseFloat(location!.lon) === saved.lon;
      const response = await fetch("/api/chart/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          birthDate,
          birthTime: unknownTime ? null : birthTime,
          unknownTime,
          latitude: parseFloat(location!.lat),
          longitude: parseFloat(location!.lon),
          cityName: location!.display_name,
          // The zone saved with this birthplace, which they may have corrected by hand.
          ...(samePlace && saved.timezone ? { timezone: saved.timezone } : {}),
          zodiacSystem,
          ...(zodiacSystem === "sidereal" ? { ayanamsa } : {}),
          nodeType: savedSystem?.nodeType ?? null,
          // A saved house system belongs to the zodiac it was chosen with; if the
          // zodiac changed here, fall back to that zodiac's default (null).
          houseSystem: savedSystem?.zodiacSystem === zodiacSystem ? savedSystem.houseSystem : null,
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || "Chart calculation failed. Please try again.");
      }

      const chartData = await response.json();

      // Step 2a: If editing, user is already logged in — just update
      if (isEdit) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await updateChart(session.user.id, chartData);
          // Keep "how sure are you of the time" in step, unless the time is the same one.
          if ((unknownTime ? null : birthTime) !== saved?.time) {
            await supabase.from("profiles").update({ birth_time_precision: unknownTime ? "unknown" : "exact" }).eq("id", session.user.id);
            invalidateProfile();
          }
          router.push("/home");
          return;
        }
      }

      // Step 2b: signed in, making a chart: it goes on their account. It used to
      // stay in the tab, so it was gone the next time they opened the app.
      const { data: { session: current } } = await supabase.auth.getSession();
      if (current?.user) {
        if (await saveChartIfNone(current.user.id, chartData)) {
          sessionStorage.removeItem(OTHER_CHART_KEY);
          router.push("/home");
        } else {
          sessionStorage.setItem(OTHER_CHART_KEY, JSON.stringify(chartData));
          sessionStorage.removeItem("chartResult");
          router.push("/chart/result");
        }
        return;
      }

      // Step 2b: If they want to save, create account (or sign in) and save
      if (wantsSave) {
        let userId: string | null = null;

        if (hasAccount) {
          // Sign in
          const { data, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (signInError) {
            if (signInError.message.includes("Invalid login")) {
              throw new Error("Wrong email or password. Try again.");
            }
            throw signInError;
          }
          userId = data.user?.id || null;
        } else {
          // Sign up
          const { data, error: signUpError } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { name: name.trim() } },
          });
          if (signUpError) {
            if (signUpError.message.includes("already registered")) {
              throw new Error("That email already has an account. Check \"I already have an account\" and sign in.");
            }
            if (signUpError.message.includes("Password should be")) {
              throw new Error("Password needs to be at least 6 characters.");
            }
            throw signUpError;
          }

          if (data.user && data.session) {
            userId = data.user.id;
          } else if (data.user && !data.session) {
            // Email confirmation required — save chart to sessionStorage for now
            sessionStorage.setItem("chartResult", JSON.stringify(chartData));
            sessionStorage.removeItem(OTHER_CHART_KEY);
            sessionStorage.setItem("pendingSave", "true");
            // Not signed in until they open that email, so /home would bounce
            // them to /welcome. Show the chart, which also says to check it.
            router.push("/chart/result");
            return;
          }
        }

        if (userId) {
          if (isEdit) {
            await updateChart(userId, chartData);
          } else if (!(await saveChartIfNone(userId, chartData))) {
            // The account they signed in to already has a chart. Keep it, and
            // let the chart page ask which one should be theirs.
            sessionStorage.setItem(OTHER_CHART_KEY, JSON.stringify(chartData));
            sessionStorage.removeItem("chartResult");
            sessionStorage.removeItem("pendingSave");
            router.push("/chart/result");
            return;
          }
          router.push("/home");
          return;
        }
      }

      // No save — just store in sessionStorage
      sessionStorage.setItem("chartResult", JSON.stringify(chartData));
      sessionStorage.removeItem(OTHER_CHART_KEY);
      sessionStorage.removeItem("pendingSave");
      // /home needs an account: it sent signed-out people to /welcome, so they
      // made a chart and never saw it. They get the chart page instead.
      router.push("/chart/result");
    } catch (err) {
      const said = err instanceof Error ? err.message : "";
      setError(!said || /fetch|network|load failed/i.test(said) ? "We couldn't reach Mapped, so nothing was saved. Check your connection and try again." : said);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (editState === "failed") return <ChartDidNotLoad />;
  if (editState === "loading") {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
      </main>
    );
  }

  // Shared input class
  const inputClass = `w-full px-4 py-3.5 rounded-xl bg-surface border border-foreground/18
                      text-foreground placeholder:text-muted
                      focus:outline-none focus:border-terracotta/50 focus:ring-1 focus:ring-terracotta/25
                      text-base`;

  return (
    <main className="flex-1 flex flex-col px-6 py-8 max-w-lg mx-auto w-full">
      {/* Top bar: back + sign in */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={() => goBack("/home", (href) => router.push(href))}
          className="text-muted text-sm hover:text-foreground transition-colors"
        >
          &larr; back
        </button>
        {/* Editing means they're already signed in; the sign-in link only
            confused them there. */}
        {!isEdit && !me && (
          <button
            onClick={() => router.push("/account?mode=signin")}
            className="text-amber text-sm hover:text-amber/80 transition-colors font-medium"
          >
            Already have an account? <span className="underline">Sign in</span>
          </button>
        )}
      </div>

      {/* Page heading */}
      <h1
        className="text-3xl mb-2 text-foreground"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {isEdit ? "Edit your chart" : "Your birth data"}
      </h1>
      <p className="text-muted text-sm mb-8">
        {isEdit ? "Update your details and we'll recalculate." : "The more accurate your data, the more accurate your chart."}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Full name */}
        <div className="flex flex-col gap-2">
          <label className="text-xs uppercase tracking-widest text-muted">
            Full name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Taylor"
            aria-label="Full name"
            className={inputClass}
          />
        </div>

        {/* Birth date */}
        <div className="flex flex-col gap-2">
          <label className="text-xs uppercase tracking-widest text-muted">
            Birth date
          </label>
          <input
            type="date"
            value={birthDate}
            max={localDay()}
            min="1800-01-01"
            onChange={(e) => setBirthDate(e.target.value)}
            aria-label="Birth date"
            className={`${inputClass}`}
          />
          {birthDate > localDay() && <p role="status" className="text-terracotta text-xs">That date is in the future. Check the year.</p>}
          {birthDate && birthDate < "1800-01-01" && <p role="status" className="text-terracotta text-xs">Charts go back to 1800. Check the year.</p>}
        </div>

        {/* Birth time */}
        <div className="flex flex-col gap-2">
          <label className="text-xs uppercase tracking-widest text-muted">
            Birth time
          </label>
          <input
            type="time"
            value={birthTime}
            onChange={(e) => setBirthTime(e.target.value)}
            disabled={unknownTime}
            aria-label="Birth time"
            className={`${inputClass}
                       ${unknownTime ? "opacity-40 cursor-not-allowed" : ""}`}
          />

          {/* Unknown time toggle */}
          <button
            type="button"
            role="checkbox"
            aria-checked={unknownTime}
            onClick={handleUnknownTimeToggle}
            className="flex items-center gap-2 mt-1 self-start group"
          >
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center transition-all
                         ${unknownTime
                           ? "bg-terracotta border-terracotta"
                           : "border-foreground/20 group-hover:border-foreground/40"
                         }`}
            >
              {unknownTime && (
                <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="#F7EDDA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </span>
            <span className="text-sm text-muted group-hover:text-foreground transition-colors">
              I don&apos;t know my exact birth time
            </span>
          </button>

          {unknownTime && (
            <p className="text-xs text-amber/50 mt-1 pl-6">
              Without a time, your rising sign, houses, and angles can&apos;t be
              calculated, so we&apos;ll leave them out. If the Sun or Moon changed signs
              that day, we&apos;ll show both possibilities. You can add your time later.
            </p>
          )}
        </div>

        {/* Birth city */}
        <div className="flex flex-col gap-2">
          <label className="text-xs uppercase tracking-widest text-muted">
            Birth city
          </label>
          <CitySearch
            value={cityQuery}
            onChange={(val) => {
              setCityQuery(val);
              if (location && val !== location.display_name) {
                setLocation(null);
              }
            }}
            onSelect={(loc) => setLocation(loc)}
          />
          {location && (
            <p className="text-xs text-sage mt-1">
              &#10003; {location.display_name}
            </p>
          )}
        </div>

        {/* Zodiac system selector */}
        <div className="flex flex-col gap-3">
          <label className="text-xs uppercase tracking-widest text-muted">
            Zodiac system
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setZodiacSystem("tropical")}
              className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all border
                ${zodiacSystem === "tropical"
                  ? "bg-terracotta/15 border-terracotta/40 text-terracotta"
                  : "bg-surface border-foreground/18 text-muted hover:border-foreground/20"
                }`}
            >
              Western
              <span className="block text-[10px] mt-0.5 opacity-60">Tropical</span>
            </button>
            <button
              type="button"
              onClick={() => setZodiacSystem("sidereal")}
              className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all border
                ${zodiacSystem === "sidereal"
                  ? "bg-terracotta/15 border-terracotta/40 text-terracotta"
                  : "bg-surface border-foreground/18 text-muted hover:border-foreground/20"
                }`}
            >
              Vedic
              <span className="block text-[10px] mt-0.5 opacity-60">Sidereal</span>
            </button>
          </div>

          {/* Ayanamsa selector — only shown for sidereal */}
          {zodiacSystem === "sidereal" && (
            <div className="flex flex-col gap-2 animate-in fade-in duration-200">
              <label className="text-xs text-muted">Ayanamsa</label>
              <div className="flex gap-2">
                {([
                  { value: "lahiri", label: "Lahiri" },
                  { value: "krishnamurti", label: "KP" },
                  { value: "raman", label: "Raman" },
                ] as const).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAyanamsa(opt.value)}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all border
                      ${ayanamsa === opt.value
                        ? "bg-amber/15 border-amber/40 text-amber"
                        : "bg-surface border-foreground/18 text-muted hover:border-foreground/20"
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-muted">
                Most Vedic astrologers use Lahiri. Choose based on your tradition.
              </p>
            </div>
          )}
        </div>

        {/* Save my chart checkbox. Someone signed in has nothing to choose: it saves to their account. */}
        {!me && !isEdit && <div className="flex flex-col gap-3 border-t border-foreground/8 pt-6">
          <button
            type="button"
            role="checkbox"
            aria-checked={wantsSave}
            onClick={() => setWantsSave(!wantsSave)}
            className="flex items-center gap-3 self-start group"
          >
            <span
              className={`w-5 h-5 rounded border flex items-center justify-center transition-all
                         ${wantsSave
                           ? "bg-terracotta border-terracotta"
                           : "border-foreground/20 group-hover:border-foreground/40"
                         }`}
            >
              {wantsSave && (
                <svg width="12" height="10" viewBox="0 0 10 8" fill="none">
                  <path d="M1 4L3.5 6.5L9 1" stroke="#F7EDDA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </span>
            <span className="text-sm text-secondary group-hover:text-foreground transition-colors">
              Save my chart so I don&apos;t have to enter this again
            </span>
          </button>

          {/* Account fields — slide in when checked */}
          {wantsSave && (
            <div className="flex flex-col gap-3 pl-8 animate-in fade-in duration-200">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                aria-label="Email"
                className={inputClass}
              />
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (6+ characters)"
                aria-label="Password"
                aria-describedby="password-hint-new"
                minLength={6}
                className={inputClass}
              />
              {password.length > 0 && password.length < 6 && (
                <p id="password-hint-new" className="text-terracotta text-[11px]" role="status">
                  Passwords need at least 6 characters — {6 - password.length} more to go.
                </p>
              )}

              {/* Already have an account toggle */}
              <button
                type="button"
                role="checkbox"
                aria-checked={hasAccount}
                onClick={() => setHasAccount(!hasAccount)}
                className="flex items-center gap-2 self-start group"
              >
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-all
                             ${hasAccount
                               ? "bg-terracotta border-terracotta"
                               : "border-foreground/20 group-hover:border-foreground/40"
                             }`}
                >
                  {hasAccount && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4L3.5 6.5L9 1" stroke="#F7EDDA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </span>
                <span className="text-xs text-muted group-hover:text-foreground transition-colors">
                  I already have an account
                </span>
              </button>
              {!hasAccount && (
                <p className="text-secondary text-[11px] leading-relaxed">
                  By creating an account, you agree to our{" "}
                  <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-terracotta underline">Terms</a> and{" "}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-terracotta underline">Privacy Policy</a>.
                </p>
              )}
            </div>
          )}
        </div>}

        {/* Error message */}
        {error && (
          <p role="alert" className="text-terracotta text-sm text-center">{error}</p>
        )}

        {/* Submit button */}
        <button
          type="submit"
          disabled={!isValid || isSubmitting}
          className={`w-full py-4 rounded-full font-semibold text-base tracking-wide transition-all duration-200
                     ${isValid && !isSubmitting
                       ? "bg-terracotta text-cream hover:bg-terracotta-light active:scale-[0.98]"
                       : "bg-foreground/10 text-muted cursor-not-allowed"
                     }`}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-cream/30 border-t-cream rounded-full animate-spin" role="status" aria-label="Loading" />
              {wantsSave || me ? "Calculating & saving..." : "Calculating..."}
            </span>
          ) : wantsSave || me ? (
            "Calculate & save my chart"
          ) : (
            "Calculate my chart"
          )}
        </button>
        {started && needs.length > 0 && <p role="status" className="text-muted text-xs text-center -mt-3">Still needed: {needs.join("; ")}.</p>}
      </form>
    </main>
  );
}
