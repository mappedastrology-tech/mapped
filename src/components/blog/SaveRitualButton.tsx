"use client";

/**
 * The heart on a ritual in a holiday post. A tap puts the ritual on the
 * Saved shelf of the app's Rituals page (lib/savedRituals), on this device
 * and, when they are signed in, on their account, so it is on their phone too.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSavedRitualIds, toggleSavedRitual, SAVED_RITUALS_EVENT, type SavedRitualContent } from "@/lib/savedRituals";
import { supabase } from "@/lib/supabase";
import { appLaunched } from "@/lib/launch";

const Heart = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.2-4.5-9.7-8.8C.4 7.9 2.9 4.2 6.4 4.2 8.9 4.2 11 6.3 12 7.5c1-1.2 3.1-3.3 5.6-3.3 3.5 0 6 3.7 4.1 7.3C19.2 15.8 12 20.3 12 20.3z" /></svg>
);

export function SaveRitualButton({ id, content }: { id: string; content: SavedRitualContent }) {
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const read = () => setSaved(getSavedRitualIds().includes(id));
    read();
    window.addEventListener(SAVED_RITUALS_EVENT, read);
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session)).catch(() => {});
    return () => window.removeEventListener(SAVED_RITUALS_EVENT, read);
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(false), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const tap = async () => {
    const now = await toggleSavedRitual(id, content);
    setSaved(now);
    setToast(now);
  };

  const canOpenApp = signedIn || appLaunched();
  return (
    <>
      <button type="button" className="mw-save" aria-pressed={saved} onClick={tap}>
        <Heart /><span>{saved ? "Saved" : "Save ritual"}</span>
      </button>
      {toast && (
        <div className="mw-toast" role="status">
          &ldquo;{content.title}&rdquo; is saved to your rituals in Mapped.{" "}
          {canOpenApp ? <Link href="/learn#saved-shelf">Open my saved rituals</Link> : null}
          {!signedIn && <small>{appLaunched() ? "Sign in to Mapped to see it on your phone too." : "It is saved on this device. When the Mapped app opens, signing in carries it to your phone too."}</small>}
        </div>
      )}
    </>
  );
}

/** "3 saved" next to the rituals, kept current as they tap. */
export function SavedCount({ ids }: { ids: string[] }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const read = () => { const s = new Set(getSavedRitualIds()); setN(ids.filter((i) => s.has(i)).length); };
    read();
    window.addEventListener(SAVED_RITUALS_EVENT, read);
    return () => window.removeEventListener(SAVED_RITUALS_EVENT, read);
  }, [ids]);
  return <>{n} of {ids.length} saved</>;
}
