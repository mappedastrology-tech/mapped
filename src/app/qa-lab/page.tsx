"use client";

// TEMPORARY, preview only: shows the support card and the password eye
// without sending Dolly a crisis message. Remove before merging PR #153.

import { useState } from "react";
import CrisisCard from "@/components/CrisisCard";
import PasswordInput from "@/components/PasswordInput";

export default function QaLab() {
  const [dark, setDark] = useState(false);
  const flip = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
  };
  return (
    <main className="min-h-screen px-5 py-8" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <button type="button" onClick={flip} style={{ marginBottom: 16, fontSize: 13, textDecoration: "underline" }}>
        Switch to {dark ? "light" : "dark"}
      </button>
      <CrisisCard />
      <div style={{ marginTop: 24 }}>
        <PasswordInput
          aria-label="Password"
          placeholder="Password"
          autoComplete="off"
          className="w-full px-4 py-3.5 rounded-xl bg-surface border border-foreground/18 text-foreground text-base placeholder:text-muted"
        />
      </div>
    </main>
  );
}
