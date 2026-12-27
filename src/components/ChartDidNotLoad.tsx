"use client";

/**
 * Shown when asking for the chart failed, as opposed to there being no chart.
 * A dropped connection used to send people who already have a chart back to
 * "make your chart".
 */
export default function ChartDidNotLoad() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-2xl text-foreground mb-2" style={{ fontFamily: "var(--font-heading)" }}>Your chart did not load</h1>
      <p className="text-secondary text-sm mb-6 max-w-xs leading-relaxed">
        Your birth details are safe. Check your connection and try again.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="px-8 min-h-[44px] rounded-full font-semibold text-sm"
        style={{ background: "var(--brass)", color: "var(--on-brass)" }}
      >
        Try again
      </button>
    </main>
  );
}
