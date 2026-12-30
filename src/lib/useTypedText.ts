"use client";

/**
 * A text field on a page that arrives as finished HTML.
 *
 * Someone on a slow connection can start typing before the page's scripts have
 * loaded. A field React controls (`value={…}`) is emptied the moment they do,
 * so the first few letters, or a whole email address, vanish. This one is left
 * alone by React and read once when the scripts arrive, so nothing typed is lost.
 */
import { useEffect, useRef, useState, type ChangeEvent } from "react";

export function useTypedText() {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  useEffect(() => {
    const early = ref.current?.value;
    if (early) setText(early);
  }, []);
  return { text, field: { ref, onChange: (e: ChangeEvent<HTMLInputElement>) => setText(e.target.value) } };
}
