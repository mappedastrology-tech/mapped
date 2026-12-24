"use client";

/** Shown on the Learn home when someone's progress could not be loaded, so a
 *  dropped connection doesn't look like a level lost. */
export default function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="status" className="rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1" style={{ background: "var(--lib-card)", border: "1px solid var(--lib-wrong)", marginTop: 12 }}>
      <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--lib-body)" }}>
        We couldn&rsquo;t load your progress just now. Nothing is lost.
      </p>
      <button type="button" onClick={onRetry} className="text-[13.5px] font-bold" style={{ minHeight: 44, color: "var(--brass)" }}>
        Try again
      </button>
    </div>
  );
}
