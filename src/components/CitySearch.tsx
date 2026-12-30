"use client";

import { useState, useEffect, useRef } from "react";

export interface LocationResult {
  display_name: string;
  lat: string;
  lon: string;
}

interface CitySearchProps {
  onSelect: (location: LocationResult) => void;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Query -> results, for this page load. Shared across mounts: the chart form,
 * onboarding, account settings and maps all use this picker.
 */
const lookupCache = new Map<string, LocationResult[]>();

export default function CitySearch({ onSelect, value, onChange }: CitySearchProps) {
  const [results, setResults] = useState<LocationResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // "no results" and "the lookup failed" look identical to a user unless we say
  // which happened. Chart creation is the only funnel into the app, and this is
  // the field it hinges on, so a dropped request has to read as retryable
  // instead of as "your city isn't in the list".
  const [status, setStatus] = useState<"ok" | "empty" | "error">("ok");
  // The shown results came from "Search a bigger list" (OpenStreetMap), not ours.
  const [wide, setWide] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const justSelected = useRef(false);
  // Only typing starts a search. A saved city put back into the box must not
  // open a list of suggestions by itself.
  const typed = useRef(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /**
   * Looked up only when pressed. OpenStreetMap's search is a donated service
   * that doesn't allow search-as-you-type, so typing uses our own list.
   */
  async function searchBiggerList() {
    setIsLoading(true);
    setStatus("ok");
    try {
      const response = await fetch(`/api/geocode?wide=1&q=${encodeURIComponent(value)}`);
      const data = await response.json().catch(() => ({ places: [] }));
      if (!response.ok) throw new Error(data?.error || `Lookup failed (${response.status})`);
      const places = Array.isArray(data.places) ? data.places : [];
      setWide(true);
      setResults(places);
      setStatus(places.length > 0 ? "ok" : "empty");
      setIsOpen(places.length > 0);
    } catch {
      setResults([]);
      setStatus("error");
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setWide(false);
    // Don't re-search after selecting a result
    if (justSelected.current) {
      justSelected.current = false;
      return;
    }

    if (!typed.current) return;

    if (value.length < 3) {
      setResults([]);
      setIsOpen(false);
      setStatus("ok");
      return;
    }

    // Answer from the session cache without a round trip. Typing a city name
    // walks through its own prefixes and then back again on a correction, so
    // the same handful of queries repeat constantly.
    const key = value.trim().toLowerCase();
    const remembered = lookupCache.get(key);
    if (remembered) {
      setResults(remembered);
      setStatus(remembered.length > 0 ? "ok" : "empty");
      setIsOpen(remembered.length > 0);
      return;
    }

    const controller = new AbortController();
    // The last answer was for other letters: "No cities matched" must not stay
    // up while the new ones are being looked for.
    setStatus("ok");
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        // Our own route, not the geocoder directly. A User-Agent set on a
        // browser fetch is silently dropped, so the old call could not
        // identify itself to a donated service that asks callers to; the
        // server side can, and can cache across everyone.
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(value)}`, {
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({ places: [] }));
        if (!response.ok) throw new Error(data?.error || `Lookup failed (${response.status})`);

        const places = Array.isArray(data.places) ? data.places : [];
        lookupCache.set(key, places);
        setResults(places);
        setStatus(places.length > 0 ? "ok" : "empty");
        setIsOpen(places.length > 0);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setResults([]);
        setStatus("error");
        setIsOpen(false);
      } finally {
        setIsLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  /**
   * Keyboard control of the suggestion list.
   *
   * There was none. The only way to choose a city was to CLICK a suggestion,
   * and choosing one is what sets `location` — which the signup button's
   * `disabled` condition requires. So someone using a keyboard or a screen
   * reader could fill in every field, never be able to select a city, and
   * find the submit button had left the tab order entirely, with nothing
   * said and nothing to explain it. They could not create an account at all.
   */
  const [active, setActive] = useState(-1);
  useEffect(() => { setActive(-1); }, [results]);

  const choose = (result: (typeof results)[number]) => {
    justSelected.current = true;
    onSelect(result);
    onChange(result.display_name);
    setIsOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      // Only when a suggestion is highlighted — otherwise Enter should submit
      // the form, not be swallowed here.
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setActive(-1);
    }
  };

  const listId = "city-search-results";

  return (
    <div ref={wrapperRef} className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => { typed.current = true; onChange(e.target.value); }}
        onKeyDown={onKeyDown}
        placeholder="Start typing a city..."
        aria-label="Search cities"
        autoComplete="off"
        role="combobox"
        aria-expanded={isOpen && results.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        /* text-base, not text-sm: iOS zooms the whole page in when a field
           under 16px takes focus, and never zooms back out. Every other field
           on the chart form is already 16px, so this one was the only thing
           lurching the page mid-signup. */
        className="w-full px-4 py-2.5 rounded-xl bg-card/50 border border-foreground/15
                   text-foreground placeholder:text-muted
                   focus:outline-none focus:border-terracotta focus:ring-2 focus:ring-terracotta/20
                   text-base"
      />

      {/*
        "No results" and "lookup failed" were both announced; success was not,
        so a blind user typed a city, heard nothing at all, and had no reason
        to think there was a list to choose from.
      */}
      <p role="status" aria-live="polite" className="sr-only">
        {isLoading
          ? "Searching cities"
          : isOpen && results.length > 0
          ? `${results.length} ${results.length === 1 ? "city" : "cities"} found. Use up and down arrows to choose one, then press Enter.`
          : ""}
      </p>

      {isLoading && (
        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-terracotta/30 border-t-terracotta rounded-full animate-spin" role="status" aria-label="Loading" />
        </div>
      )}

      {/* Says what is true: the lookup is down, not their connection. This used
          to tell people to check their wifi, which sent them to reboot a router
          over a geocoder returning 429. */}
      {!isLoading && status === "error" && value.length >= 3 && (
        <p role="status" className="mt-2 text-xs text-terracotta">
          City search isn&apos;t responding right now. Keep typing to retry — it
          usually comes back within a moment.{" "}
          {!wide && <button type="button" onClick={searchBiggerList} className="underline min-h-[44px]">Search a bigger list</button>}
        </p>
      )}

      {!isLoading && status === "empty" && value.length >= 3 && (
        <p role="status" className="mt-2 text-xs text-muted">
          No cities matched &ldquo;{value}&rdquo;.{" "}
          {wide
            ? <>Try the city name on its own, or a larger nearby city.</>
            : <button type="button" onClick={searchBiggerList} className="underline min-h-[44px]">Search a bigger list</button>}
        </p>
      )}

      {isOpen && results.length > 0 && (
        <div
          className="absolute z-50 w-full mt-2 rounded-xl border border-foreground/15 overflow-hidden bg-elevated"
          style={{
            boxShadow:
              "0 12px 28px -8px rgba(42, 31, 24, 0.25), 0 4px 10px -4px rgba(42, 31, 24, 0.15)",
          }}
        >
        <ul id={listId} role="listbox" aria-label="City suggestions">
          {results.map((result, index) => (
            <li
              key={index}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={active === index}
              // The row itself is the option now. A <button> inside an option
              // gives a screen reader two things to announce for one choice.
              onMouseDown={(e) => { e.preventDefault(); choose(result); }}
              onMouseEnter={() => setActive(index)}
              className={`w-full text-left px-4 py-2.5 text-xs text-foreground cursor-pointer
                         border-b border-foreground/8 last:border-b-0 transition-colors
                         ${active === index ? "bg-terracotta/15" : ""}`}
            >
              {result.display_name}
            </li>
          ))}
        </ul>
          {/* The credit is required by each list's licence (GeoNames CC BY 4.0,
              OpenStreetMap ODbL). */}
          <div className="px-4 py-1 text-[11px] text-muted border-t border-foreground/10 flex flex-wrap items-center justify-between gap-x-3">
            {wide ? <span className="py-1">Places &copy; OpenStreetMap contributors</span> : (
              <>
                <span className="py-1">Not here? Add the state or country, or <button type="button" onClick={searchBiggerList} className="underline min-h-[32px]">search a bigger list</button>.</span>
                <span className="py-1">City list: GeoNames</span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
