"use client";

import { forwardRef, useState, type InputHTMLAttributes } from "react";

/**
 * A password box with an eye button that shows or hides what was typed.
 *
 * It starts hidden. The button is type="button" so it never submits the
 * form, and it is a real button, so Tab reaches it and Enter or Space
 * presses it. The input keeps its own autoComplete, name and id, so
 * password managers still find and fill it.
 */
type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput(
  { style, ...rest },
  ref,
) {
  const [shown, setShown] = useState(false);
  const what = typeof rest["aria-label"] === "string" ? rest["aria-label"].toLowerCase() : "password";
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <input
        ref={ref}
        {...rest}
        type={shown ? "text" : "password"}
        // Shown text must not be auto-corrected or capitalised on phones.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        style={{ ...style, paddingRight: 48 }}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? `Hide ${what}` : `Show ${what}`}
        aria-pressed={shown}
        title={shown ? "Hide password" : "Show password"}
        style={{
          position: "absolute", top: 0, right: 0, bottom: 0, width: 44,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "transparent", border: 0, padding: 0, cursor: "pointer",
          color: "currentColor", opacity: 0.7,
        }}
      >
        {shown ? (
          // Eye with a line through it: tap to hide.
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3l18 18" />
            <path d="M10.6 5.1A9.9 9.9 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.3 2.4-2.6 3.7" />
            <path d="M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7 1.8 0 3.4-.5 4.8-1.3" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12c1-2.5 5-7 10-7s9 4.5 10 7c-1 2.5-5 7-10 7S3 14.5 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
});

export default PasswordInput;
