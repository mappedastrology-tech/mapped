"use client";

/**
 * Palmistry Tab — palm profiles.
 *
 * The landing lists people (You first, then friends you've added). Each person
 * has a Right and Left hand reading. First time you open a person with no
 * readings, it guides you through scanning both hands, then builds their page.
 * You can add a friend's palm, reopen any reading, re-scan, and share a reading
 * as an image.
 *
 * The photo is analyzed in-memory and discarded — never stored. Reading TEXT is
 * saved to local storage (instant) and synced to Supabase (across devices).
 */

import { chosenNameOf } from "@/lib/chosenName";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { authedFetch } from "@/lib/authedFetch";
import ConfirmDialog from "@/components/ConfirmDialog";
import AiConsentScreen from "@/components/AiConsentScreen";
import { readAiConsent } from "@/lib/aiConsent";
import { SHARE_SAID, sharePalmReadingAsImage } from "@/lib/shareCard";
import PalmHand from "@/components/palm/PalmHand";
import PalmMap from "@/components/palm/PalmMap";
import { Alert, MainButton, PalmBar, PalmSmallPrint, QuietButton, StepPanel, TextButton } from "@/components/palm/palmUi";
import { SERIF, SectionTitle, UI, toneStyle, type Tone } from "@/components/learn/learnUi";
import { LINES } from "@/lib/palmLines";
import {
  SECTION_ORDER,
  type Hand,
  type PalmReading,
  type ReadingSection,
} from "@/lib/palmistry";

type View =
  | "people" | "person" | "addPerson"
  | "handoff" | "camera" | "preview" | "loading" | "consent" | "unreadable";

interface Palm {
  hand: Hand;
  reading: PalmReading;
  savedAt: string;
  /** True once the account holds this reading; missing or false means this device may be the only copy. */
  synced?: boolean;
}
interface Person {
  id: string;
  name: string;
  isSelf: boolean;
  hands: { right: Palm | null; left: Palm | null };
}

const SELF_ID = "self";
const storageKey = (uid: string | null) => `mapped:palmPeople:${uid || "anon"}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const handMeaning = (h: Hand, self = true) => {
  const who = self ? "you" : "they";
  return h === "right" ? `Who ${who} are now, and what ${who}’re building` : `What ${who} were born with`;
};
const newId = () =>
  (globalThis.crypto?.randomUUID?.() as string | undefined) || `p${Date.now()}`;

function orderedSections(r: PalmReading): ReadingSection[] {
  const byKey = new Map(r.sections.map((s) => [s.key, s]));
  const ordered = SECTION_ORDER.map(({ key }) => byKey.get(key)).filter(
    (s): s is ReadingSection => Boolean(s),
  );
  const extra = r.sections.filter((s) => !SECTION_ORDER.some((o) => o.key === s.key));
  return [...ordered, ...extra];
}

function ensureSelf(list: Person[], name: string): Person[] {
  const self = list.find((p) => p.isSelf);
  if (self) {
    if (name && (!self.name || self.name === "You")) self.name = name;
    return list;
  }
  return [{ id: SELF_ID, name: name || "You", isSelf: true, hands: { right: null, left: null } }, ...list];
}
function sortPeople(list: Person[]): Person[] {
  return [...list].sort((a, b) =>
    a.isSelf === b.isSelf ? a.name.localeCompare(b.name) : a.isSelf ? -1 : 1,
  );
}
function statusText(p: Person): string {
  const r = !!p.hands.right, l = !!p.hands.left;
  if (r && l) return "Both hands read";
  if (r) return "Right hand read";
  if (l) return "Left hand read";
  return "Not read yet";
}

/** Puts one reading in the account. False when it didn't get there; the next visit tries again. */
async function savePalm(userId: string, person: { id: string; name: string; isSelf: boolean }, palm: Palm): Promise<boolean> {
  try {
    const { error } = await supabase.from("palm_readings").upsert(
      {
        user_id: userId, person_id: person.id, person_name: person.name,
        is_self: person.isSelf, hand: palm.hand, reading: palm.reading, updated_at: palm.savedAt,
      },
      { onConflict: "user_id,person_id,hand" },
    );
    return !error;
  } catch {
    return false;
  }
}

export default function PalmistryTab() {
  const [view, setView] = useState<View>("person");
  const [people, setPeople] = useState<Person[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState<string>(SELF_ID);
  const [activeHand, setActiveHand] = useState<Hand>("right"); // the hand being read

  // Scan session
  const [scanPersonId, setScanPersonId] = useState<string>(SELF_ID);
  const [scanHand, setScanHand] = useState<Hand>("right");
  const [guided, setGuided] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");

  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unreadableReason, setUnreadableReason] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [shareSaid, setShareSaid] = useState("");

  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Counts camera starts and stops, so one that opens after you've left is shut again.
  const cameraRun = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ─── Auth / name ─── */
  useEffect(() => {
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        setUserId(session.user.id);
        const metaName =
          chosenNameOf(session.user) || "";
        if (metaName) setUserName(metaName);
        if (!metaName) {
          const { data } = await supabase
            .from("charts").select("name").eq("user_id", session.user.id)
            .order("created_at", { ascending: false }).limit(1).single();
          if (data?.name) setUserName(data.name);
        }
      } catch {
        /* name optional */
      }
    })();
  }, []);

  const persistPeople = useCallback(
    (list: Person[]) => {
      try {
        localStorage.setItem(storageKey(userId), JSON.stringify(list));
      } catch {
        /* storage unavailable */
      }
    },
    [userId],
  );

  /* ─── Load: local registry first, then merge cloud readings ─── */
  useEffect(() => {
    let local: Person[] = [];
    try {
      const raw = localStorage.getItem(storageKey(userId));
      if (raw) local = JSON.parse(raw) as Person[];
    } catch {
      /* ignore */
    }
    local = sortPeople(ensureSelf(local, userName));
    setPeople(local);

    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("palm_readings")
          .select("person_id, person_name, is_self, hand, reading, updated_at")
          .eq("user_id", userId);
        if (error || !data || cancelled) return;
        const map = new Map<string, Person>();
        for (const p of local) {
          const hands = { ...p.hands };
          // The account had it and no longer does: removed on another device.
          // It used to come back from this one's copy.
          for (const h of ["right", "left"] as const) {
            if (hands[h]?.synced && !data.some((d) => d.person_id === p.id && d.hand === h)) hands[h] = null;
          }
          if (!p.isSelf && (p.hands.right || p.hands.left) && !hands.right && !hands.left) continue;
          map.set(p.id, { ...p, hands });
        }
        for (const row of data as {
          person_id: string; person_name: string; is_self: boolean;
          hand: string; reading: PalmReading; updated_at: string;
        }[]) {
          let person = map.get(row.person_id);
          if (!person) {
            person = { id: row.person_id, name: row.person_name, isSelf: row.is_self, hands: { right: null, left: null } };
            map.set(row.person_id, person);
          }
          person.name = row.person_name || person.name;
          person.isSelf = row.is_self ?? person.isSelf;
          if (row.hand === "right" || row.hand === "left") {
            // A newer reading that never reached the account stays: the older
            // one used to replace it on the next visit.
            const here = person.hands[row.hand];
            const keep = here && !here.synced && Date.parse(here.savedAt) > Date.parse(row.updated_at);
            if (!keep) person.hands[row.hand] = { hand: row.hand, reading: row.reading, savedAt: row.updated_at, synced: true };
          }
        }
        for (const p of map.values()) {
          for (const h of ["right", "left"] as const) {
            const palm = p.hands[h];
            if (palm && !palm.synced) palm.synced = await savePalm(userId, p, palm);
          }
        }
        const merged = sortPeople(ensureSelf(Array.from(map.values()), userName));
        if (cancelled) return;
        setPeople(merged);
        persistPeople(merged);
      } catch {
        /* offline — local stands */
      }
    })();
    return () => { cancelled = true; };
  }, [userId, userName, persistPeople]);

  // Each step starts at its top; they used to open wherever the last one was scrolled to.
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  /* ─── Camera ─── */
  const stopCamera = useCallback(() => {
    cameraRun.current++;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async (mode: "user" | "environment") => {
    setCameraError(null);
    stopCamera();
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("unsupported");
      return;
    }
    const run = cameraRun.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      if (run !== cameraRun.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      const n = err instanceof Error ? err.name : "";
      if (n === "NotAllowedError" || n === "SecurityError") setCameraError("denied");
      else if (n === "NotFoundError" || n === "OverconstrainedError") setCameraError("notfound");
      else setCameraError("unknown");
    }
  }, [stopCamera]);

  useEffect(() => {
    // Only on the way out of the camera. Stopping on the way in would shut the
    // one that is just opening.
    if (view !== "camera") return;
    return () => stopCamera();
  }, [view, stopCamera]);

  const openCamera = useCallback(() => {
    setError(null);
    setView("camera");
    void startCamera(facingMode);
  }, [facingMode, startCamera]);

  const flipCamera = useCallback(() => {
    const next = facingMode === "user" ? "environment" : "user";
    setFacingMode(next);
    void startCamera(next);
  }, [facingMode, startCamera]);

  const downscaleToDataUrl = useCallback(
    (source: HTMLVideoElement | HTMLImageElement, sw: number, sh: number): string | null => {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(sw, sh));
      const w = Math.round(sw * scale);
      const h = Math.round(sh * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(source, 0, 0, w, h);
      return canvas.toDataURL("image/jpeg", 0.85);
    },
    [],
  );

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const dataUrl = downscaleToDataUrl(video, video.videoWidth, video.videoHeight);
    if (!dataUrl) return;
    setPhoto(dataUrl);
    stopCamera();
    setView("preview");
  }, [downscaleToDataUrl, stopCamera]);

  const onFilePicked = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const dataUrl = downscaleToDataUrl(img, img.naturalWidth, img.naturalHeight);
          if (dataUrl) { setPhoto(dataUrl); setView("preview"); }
        };
        img.onerror = () => setError("That file didn't open as a photo. Try a JPG or PNG, or take one with the camera.");
        img.src = reader.result as string;
      };
      reader.onerror = () => setError("That photo couldn't be read. Try another one.");
      setError(null);
      reader.readAsDataURL(file);
      e.target.value = "";
    },
    [downscaleToDataUrl],
  );

  /* ─── Submit ─── */
  const submit = useCallback(async () => {
    if (!photo) return;
    setError(null);
    setView("loading");
    const person = people.find((p) => p.id === scanPersonId);
    const personName = person?.name || (scanPersonId === SELF_ID ? userName || "You" : "Friend");
    try {
      // Ask before the photo leaves this device, not after.
      if ((await readAiConsent()) !== "granted") {
        setView("consent");
        return;
      }
      const res = await authedFetch("/api/palmistry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: photo, hand: scanHand, userName: personName }),
      });
      const data = await res.json().catch(() => null);
      // The server is the one that decides. If it says permission is missing,
      // ask for it, the way Dolly's page does; the photo is kept for a yes.
      if (res.status === 403 && data?.code === "ai_consent_required") {
        setView("consent");
        return;
      }
      if (!res.ok) {
        const msg =
          res.status === 401
            ? "Please sign in again to get a reading."
            : data?.error || `Something went wrong (${res.status}). Please try again.`;
        setError(msg);
        setView("preview");
        return;
      }
      if (data.ok === false) {
        setUnreadableReason(data.reason || "Couldn't read that one clearly.");
        setView("unreadable");
        return;
      }
      const newReading = data.reading as PalmReading;
      const leftDone = !!person?.hands.left;
      const meta = { id: scanPersonId, name: personName, isSelf: !!person?.isSelf };

      const palm: Palm = { hand: scanHand, reading: newReading, savedAt: new Date().toISOString() };
      const put = (kept: Palm) => setPeople((prev) => {
        const next = prev.map((p) => (p.id === scanPersonId ? { ...p, hands: { ...p.hands, [kept.hand]: kept } } : p));
        persistPeople(next);
        return next;
      });
      put(palm);
      if (userId) void savePalm(userId, meta, palm).then((synced) => { if (synced) put({ ...palm, synced }); });
      setPhoto(null);

      if (guided && scanHand === "right" && !leftDone) {
        setScanHand("left");
        setView("handoff");
      } else if (guided) {
        setGuided(false);
        setSelectedPersonId(scanPersonId);
        setActiveHand("right");
        setView("person");
      } else {
        setSelectedPersonId(scanPersonId);
        setActiveHand(scanHand);
        setView("person");
      }
    } catch {
      setError("Network error. Please try again.");
      setView("preview");
    }
  }, [photo, scanHand, scanPersonId, people, userName, guided, persistPeople, userId]);

  /* ─── Navigation ─── */
  const goPeople = useCallback(() => {
    stopCamera();
    setPhoto(null); setError(null); setUnreadableReason(""); setGuided(false);
    setView("people");
  }, [stopCamera]);

  const openPerson = useCallback((id: string) => {
    const p = people.find((x) => x.id === id);
    setActiveHand(p && !p.hands.right && p.hands.left ? "left" : "right");
    setSelectedPersonId(id);
    setView("person");
  }, [people]);

  const switchHand = useCallback((h: Hand) => {
    setActiveHand(h);
  }, []);

  const startGuidedFor = useCallback((p: Person) => {
    setScanPersonId(p.id); setGuided(true); setScanHand("right"); setError(null);
    setView("handoff");
  }, []);

  const startSingle = useCallback((p: Person, h: Hand) => {
    setScanPersonId(p.id); setGuided(false); setScanHand(h); setError(null);
    setView("handoff");
  }, []);

  const createPersonAndScan = useCallback(() => {
    const name = newPersonName.trim() || "Friend";
    const person: Person = { id: newId(), name, isSelf: false, hands: { right: null, left: null } };
    setPeople((prev) => {
      const next = sortPeople([...prev, person]);
      persistPeople(next);
      return next;
    });
    setNewPersonName("");
    startGuidedFor(person);
  }, [newPersonName, persistPeople, startGuidedFor]);

  const [removing, setRemoving] = useState<Person | null>(null);
  const [removeError, setRemoveError] = useState("");
  const keepPerson = useCallback(() => setRemoving(null), []);
  const deletePerson = useCallback(async (p: Person) => {
    // The account first. It used to be removed here either way, and came back
    // on the next visit when the account hadn't heard.
    if (userId) {
      const { error } = await supabase.from("palm_readings").delete().eq("user_id", userId).eq("person_id", p.id);
      if (error) { setRemoveError("That didn't go through, so nothing was removed. Check your internet and try again."); return; }
    }
    setRemoving(null);
    setPeople((prev) => {
      const next = prev.filter((x) => x.id !== p.id);
      persistPeople(next);
      return next;
    });
    setView("people");
  }, [persistPeople, userId]);

  const doShare = useCallback(async (person: Person, palm: Palm) => {
    setSharing(true);
    setShareSaid("");
    try {
      const highlights = orderedSections(palm.reading).slice(0, 3).map((s) => ({ title: s.title, text: s.meaning }));
      const who = person.isSelf ? (person.name && person.name !== "You" ? person.name : "My") : `${person.name}'s`;
      const fallback = `${who} ${palm.hand} hand palm reading — ${palm.reading.summary} (via Mapped)`;
      const said = await sharePalmReadingAsImage(
        {
          personName: person.isSelf && (!person.name || person.name === "You") ? "Your palm" : person.name,
          handLabel: `${cap(palm.hand)} hand · ${handMeaning(palm.hand, person.isSelf)}`,
          summary: palm.reading.summary,
          highlights,
        },
        fallback,
      );
      if (said !== "cancelled") {
        setShareSaid(SHARE_SAID[said]);
        setTimeout(() => setShareSaid(""), 2500);
      }
    } finally {
      setSharing(false);
    }
  }, []);

  const selectedPerson = people.find((p) => p.id === selectedPersonId) || null;
  const scanPerson = people.find((p) => p.id === scanPersonId) || null;
  const scanName = scanPerson?.isSelf ? "your" : (scanPerson?.name ? `${scanPerson.name}’s` : "their");
  const stepLabel = guided ? (scanHand === "right" ? "Step 1 of 2" : "Step 2 of 2") : null;
  const activePalm = selectedPerson ? selectedPerson.hands[activeHand] : null;
  const personHasReading = !!selectedPerson && (!!selectedPerson.hands.right || !!selectedPerson.hands.left);
  const pickFile = () => fileInputRef.current?.click();
  // Straight to a saved photo from the first page. The right hand goes first, as it does with the camera.
  const uploadFirst = (p: Person) => {
    setScanPersonId(p.id); setGuided(true); setScanHand("right"); setError(null);
    pickFile();
  };
  const askRemove = (p: Person) => { setRemoveError(""); setRemoving(p); };

  const bar =
    view === "people" ? <PalmBar title="Everyone’s palms" onBack={() => openPerson(SELF_ID)} backLabel="Back to your palms" />
    : view === "addPerson" ? <PalmBar title="Add a palm" onBack={goPeople} />
    : view === "person" && selectedPerson && !selectedPerson.isSelf ? <PalmBar title={selectedPerson.name} onBack={() => setView("people")} backLabel="Back to everyone’s palms" />
    : view === "person" ? <PalmBar title="Palmistry" onPeople={() => setView("people")} />
    : <PalmBar title={`${cap(scanHand)} hand`} />;

  /* ════════════════ RENDER ════════════════ */
  return (
    <div className="relative min-h-screen ln dl">
      <div aria-hidden="true" className="ln-sky" />
      <div className="relative max-w-lg mx-auto">
      {bar}
      <div style={{ padding: "0 14px 110px" }}>
      {/* ─── AI PERMISSION ─── */}
      {view === "consent" && (
        <AiConsentScreen
          onGranted={() => { void submit(); }}
          onDeclined={() => {
            setError("Dolly reads palms, and she's switched off. Your photo wasn't sent to the AI service.");
            setView("preview");
          }}
        />
      )}

      {/* ─── PEOPLE ─── */}
      {view === "people" && (
        <div className="flex flex-col" style={{ gap: 10, paddingTop: 2 }}>
          {people.map((p, i) => (
            <PersonCard key={p.id} person={p} tone={(["lav", "peach", "cream"] as const)[i % 3]} onOpen={() => openPerson(p.id)} />
          ))}
          <MainButton onClick={() => setView("addPerson")}>Add someone’s palm</MainButton>
          <PalmSmallPrint />
        </div>
      )}

      {/* ─── ADD PERSON ─── */}
      {view === "addPerson" && (
        <div className="flex flex-col" style={{ gap: 12, paddingTop: 2 }}>
          <section style={{ ...toneStyle("lav"), borderRadius: 26, padding: "17px 18px 19px" }}>
            <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 24, lineHeight: 1.12, margin: "0 0 6px" }}>Whose palm is it?</h2>
            <p style={{ fontFamily: UI, fontSize: 14, lineHeight: 1.45, margin: "0 0 13px" }}>Read a friend’s or family member’s palms, and keep their reading here too.</p>
            <label>
              <span className="sr-only">Their name</span>
              <input
                type="text" value={newPersonName} onChange={(e) => setNewPersonName(e.target.value)} placeholder="Their name, like Alex" maxLength={40}
                className="w-full outline-none dl-field-text"
                style={{ height: 50, borderRadius: 25, padding: "0 18px", background: "var(--dl-field)", color: "var(--dl-field-ink)", boxShadow: "0 0 0 1px var(--dl-edge)", fontFamily: UI, fontSize: 16 }}
              />
            </label>
          </section>
          <MainButton onClick={createPersonAndScan} arrow>Scan both hands</MainButton>
          <TextButton soft onClick={goPeople}>Cancel</TextButton>
        </div>
      )}

      {/* ─── PERSON ─── */}
      {view === "person" && selectedPerson && (
        <>
          {personHasReading ? (
            <>
              <div role="group" aria-label="Which hand" className="grid grid-cols-2" style={{ gap: 4, padding: 4, borderRadius: 24, marginTop: 2, background: "var(--dl-card)", boxShadow: "0 0 0 1px var(--dl-edge)" }}>
                {(["left", "right"] as Hand[]).map((h) => {
                  const on = activeHand === h;
                  return (
                    <button key={h} type="button" aria-pressed={on} onClick={() => switchHand(h)}
                      style={{ minHeight: 44, borderRadius: 22, fontFamily: UI, fontSize: 14, fontWeight: on ? 600 : 500, lineHeight: 1.2, background: on ? "#ddd0f3" : "transparent", color: on ? "#2b2440" : "var(--dl-ink)" }}>
                      {cap(h)} hand
                    </button>
                  );
                })}
              </div>
              <p className="text-center" style={{ fontFamily: UI, fontSize: 13, color: "var(--dl-soft)", margin: "8px 0 0" }}>{handMeaning(activeHand, selectedPerson.isSelf)}</p>

              {activePalm ? (
                <PalmMap
                  key={`${selectedPerson.id}-${activeHand}-${activePalm.savedAt}`}
                  hand={activeHand}
                  reading={activePalm.reading}
                  sharing={sharing}
                  shareSaid={shareSaid}
                  onShare={() => doShare(selectedPerson, activePalm)}
                  onRescan={() => startSingle(selectedPerson, activeHand)}
                />
              ) : (
                <section className="text-center" style={{ ...toneStyle("cream"), borderRadius: 26, marginTop: 10, padding: "14px 18px 18px" }}>
                  <div className="mx-auto" style={{ width: 190 }}><PalmHand hand={activeHand} faded /></div>
                  <h2 className="palm-head" style={{ marginTop: 12 }}>This hand hasn’t been read yet</h2>
                  <p className="palm-text" style={{ marginBottom: 14 }}>{activeHand === "left" ? "The left hand is read as what someone was born with." : "The right hand is read as who someone is now."}</p>
                  <MainButton onClick={() => startSingle(selectedPerson, activeHand)} arrow>Scan the {activeHand} hand</MainButton>
                </section>
              )}
            </>
          ) : (
            /* No readings yet */
            <>
              <section className="text-center" style={{ ...toneStyle("lav"), borderRadius: 26, marginTop: 2, padding: "16px 18px 8px" }}>
                <div className="mx-auto" style={{ width: "min(62%, 236px)" }}><PalmHand hand="right" /></div>
                <h2 className="palm-head" style={{ marginTop: 11 }}>{selectedPerson.isSelf ? "See what your hands say" : `See what ${selectedPerson.name}’s hands say`}</h2>
                <p className="palm-text" style={{ margin: "0 8px 15px" }}>Take a photo of each palm, and Dolly reads the lines.</p>
                <MainButton onClick={() => startGuidedFor(selectedPerson)} arrow>Scan {selectedPerson.isSelf ? "my" : "their"} right hand</MainButton>
                <TextButton onClick={() => uploadFirst(selectedPerson)}>Use a photo I already have</TextButton>
              </section>
              {error && <div style={{ marginTop: 12 }}><Alert>{error}</Alert></div>}
              <SectionTitle>What you’ll see</SectionTitle>
              <ul className="grid grid-cols-2" style={{ gap: 9, margin: 0, padding: 0, listStyle: "none" }}>
                {(["heartLine", "headLine", "lifeLine", "fateLine"] as const).map((k) => (
                  <li key={k} className="flex items-center" style={{ ...toneStyle("cream"), borderRadius: 18, padding: "12px 13px", gap: 11 }}>
                    <i aria-hidden="true" className="shrink-0" style={{ width: 12, height: 12, borderRadius: 6, background: LINES[k].color, boxShadow: "0 0 0 2px #fffaf0" }} />
                    <span className="min-w-0">
                      <span className="block" style={{ fontFamily: SERIF, fontSize: 18, lineHeight: 1.1 }}>{LINES[k].name}</span>
                      <span className="block" style={{ fontFamily: UI, fontSize: 12.5, color: "var(--dl-soft)", marginTop: 2 }}>{LINES[k].about}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <PalmSmallPrint drawn={!!activePalm} />
          {!selectedPerson.isSelf && (
            <div style={{ marginTop: 6 }}><TextButton soft onClick={() => askRemove(selectedPerson)}>Remove {selectedPerson.name}</TextButton></div>
          )}
        </>
      )}

      {/* ─── HANDOFF ─── */}
      {view === "handoff" && (
        <div className="flex flex-col" style={{ gap: 11, paddingTop: 2 }}>
          <StepPanel
            kicker={stepLabel}
            title={guided && scanHand === "right" ? `First, ${scanName} right hand`
              : guided && scanHand === "left" ? `Now ${scanName} left hand`
              : `Scan ${scanName} ${scanHand} hand`}
            art={<div className="mx-auto" style={{ width: 176, marginBottom: 12 }}><PalmHand hand={scanHand} /></div>}
          >
            {handMeaning(scanHand, scanPerson?.isSelf ?? true)}. Hold it flat, palm to the camera, in good light.
          </StepPanel>
          <MainButton onClick={openCamera}>Open the camera</MainButton>
          <QuietButton onClick={pickFile}>Use a photo instead</QuietButton>
          {error && <Alert>{error}</Alert>}
          <TextButton soft onClick={() => openPerson(scanPersonId)}>Cancel</TextButton>
        </div>
      )}

      {/* ─── CAMERA ─── */}
      {view === "camera" && (
        <div className="flex flex-col" style={{ gap: 11, paddingTop: 2 }}>
          {cameraError ? (
            <>
              <StepPanel title={cameraError === "denied" ? "The camera is blocked"
                : cameraError === "notfound" ? "No camera found"
                : cameraError === "unsupported" ? "The camera isn’t available"
                : "The camera didn’t start"}>
                {cameraError === "denied"
                  ? "Allow the camera in your settings, or use a photo instead."
                  : "You can use a photo of the palm instead."}
              </StepPanel>
              <MainButton onClick={pickFile}>Use a photo</MainButton>
              {error && <Alert>{error}</Alert>}
              <TextButton soft onClick={() => setView("handoff")}>Back</TextButton>
            </>
          ) : (
            <>
              <div className="relative overflow-hidden bg-black aspect-[3/4]" style={{ borderRadius: 26 }}>
                <video ref={videoRef} playsInline muted className="w-full h-full object-cover"
                  style={{ transform: facingMode === "user" ? "scaleX(-1)" : undefined }} />
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-3/5 h-3/4 border-2 border-white/60 rounded-[40%] border-dashed" />
                </div>
                <button type="button" onClick={flipCamera} aria-label="Flip camera"
                  className="absolute top-3 right-3 w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center active:scale-90 transition-transform">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M11 4H7a2 2 0 0 0-2 2v9" /><path d="m8 7-3-3-3 3" />
                    <path d="M13 20h4a2 2 0 0 0 2-2V9" /><path d="m16 17 3 3 3-3" />
                  </svg>
                </button>
                <p className="absolute bottom-3 inset-x-0 text-center text-white px-4" style={{ fontFamily: UI, fontSize: 13 }}>Center the palm in the outline</p>
              </div>
              <MainButton onClick={capture}>Take the photo</MainButton>
              <TextButton soft onClick={() => setView("handoff")}>Cancel</TextButton>
            </>
          )}
        </div>
      )}

      {/* ─── PREVIEW ─── */}
      {view === "preview" && photo && (
        <div className="flex flex-col" style={{ gap: 11, paddingTop: 2 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={`Your photo of the ${scanHand} palm`} className="w-full" style={{ borderRadius: 26, boxShadow: "0 0 0 1px var(--dl-edge)" }} />
          {error && <Alert>{error}</Alert>}
          <MainButton onClick={submit}>Read this palm</MainButton>
          <QuietButton onClick={openCamera}>Take it again</QuietButton>
          <TextButton soft onClick={() => { setPhoto(null); setError(null); openPerson(scanPersonId); }}>Cancel</TextButton>
        </div>
      )}

      {/* ─── LOADING ─── */}
      {view === "loading" && (
        <div role="status" style={{ paddingTop: 2 }}>
          {photo ? (
            <div className="relative overflow-hidden aspect-[3/4] bg-black" style={{ borderRadius: 26 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" className="w-full h-full object-cover opacity-90" />
              <div className="palm-scan-bar" />
              <div className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black/75 to-transparent text-center text-white">
                <p style={{ fontFamily: SERIF, fontSize: 22, lineHeight: 1.15, margin: 0 }}>Reading the {scanHand} hand</p>
                <p style={{ fontFamily: UI, fontSize: 13, margin: "4px 0 0" }}>Dolly is following the heart, head, life and fate lines.</p>
              </div>
            </div>
          ) : (
            <StepPanel title="Reading the lines" />
          )}
          <style>{`
            .palm-scan-bar { position:absolute; left:0; right:0; height:3px;
              background: linear-gradient(90deg, transparent, #f3c3ae, transparent);
              box-shadow: 0 0 16px 3px #f3c3ae;
              animation: palmScan 2.2s ease-in-out infinite; }
            @keyframes palmScan { 0%{top:4%} 50%{top:94%} 100%{top:4%} }
            @media (prefers-reduced-motion: reduce) { .palm-scan-bar { animation:none; top:50%; } }
          `}</style>
        </div>
      )}

      {/* ─── UNREADABLE ─── */}
      {view === "unreadable" && (
        <div className="flex flex-col" style={{ gap: 11, paddingTop: 2 }}>
          <StepPanel title="That photo was hard to read">{unreadableReason}</StepPanel>
          <MainButton onClick={openCamera}>Try again</MainButton>
          <QuietButton onClick={pickFile}>Use a photo instead</QuietButton>
          {error && <Alert>{error}</Alert>}
          <TextButton soft onClick={() => openPerson(scanPersonId)}>Back</TextButton>
        </div>
      )}
      </div>
      </div>

      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name}?`}
          message="Their palm readings are deleted from your account and can't be brought back."
          confirmLabel="Remove"
          confirmDestructive
          error={removeError}
          onConfirm={() => void deletePerson(removing)}
          onCancel={keepPerson}
        />
      )}

      <input ref={fileInputRef} type="file" accept="image/*" onChange={onFilePicked} className="hidden" aria-label="Choose a palm photo" />
    </div>
  );
}

/* ─── One person in the list ─── */
function PersonCard({ person, tone, onOpen }: { person: Person; tone: Tone; onOpen: () => void }) {
  const title = person.isSelf ? (person.name && person.name !== "You" ? person.name : "You") : person.name;
  const letter = (title || "?").trim().charAt(0).toUpperCase();
  return (
    <button type="button" onClick={onOpen} className="w-full flex items-center text-left transition-transform active:scale-[0.99]" style={{ ...toneStyle(tone), borderRadius: 22, padding: "13px 15px", gap: 14 }}>
      <span aria-hidden="true" className="shrink-0 flex items-center justify-center" style={{ width: 46, height: 46, borderRadius: 23, background: "#fffaf0", color: "#2b2440", boxShadow: "0 0 0 1px var(--ln-edge)", fontFamily: SERIF, fontSize: 21 }}>{letter}</span>
      <span className="flex-1 min-w-0">
        <span className="block truncate" style={{ fontFamily: SERIF, fontSize: 20, lineHeight: 1.15 }}>{title}{person.isSelf && title !== "You" ? " (you)" : ""}</span>
        <span className="block" style={{ fontFamily: UI, fontSize: 13, marginTop: 2 }}>{statusText(person)}</span>
      </span>
      <span aria-hidden="true" style={{ fontSize: 20 }}>›</span>
    </button>
  );
}
