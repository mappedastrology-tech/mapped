"use client";

import { useEffect, useState } from "react";
import JournalCrisisDialog from "@/components/journal/JournalCrisisDialog";
import { SUPPORT_EVENT } from "@/lib/supportCheck";

/** The journal's support card, for everywhere else someone can write (lib/supportCheck). */
export default function SupportCard() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(SUPPORT_EVENT, show);
    return () => window.removeEventListener(SUPPORT_EVENT, show);
  }, []);
  return open ? <JournalCrisisDialog onClose={() => setOpen(false)} /> : null;
}
