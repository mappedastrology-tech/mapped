"use client";

/**
 * "Turn off ad tracking" on the privacy page. Saves the choice on this
 * browser; lib/tracking reads it before loading any ad pixel. The page
 * reloads so pixels already loaded this visit are gone too.
 */
import { useEffect, useState } from "react";
import { adsOptedOut, setAdsOptOut } from "@/lib/tracking";

export default function AdTrackingChoice() {
  const [off, setOff] = useState<boolean | null>(null);
  const [gpc, setGpc] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only state, read after mount
    setOff(adsOptedOut());
    setGpc((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
  }, []);
  if (off === null) return null;
  return (
    <p>
      {gpc ? (
        <>Your browser sends Global Privacy Control, so the ad pixels are off for you.</>
      ) : (
        <>
          Ad pixels are <strong>{off ? "off" : "on"}</strong> on this browser.{" "}
          <button
            type="button"
            className="underline underline-offset-2"
            onClick={() => { setAdsOptOut(!off); location.reload(); }}
          >
            {off ? "Turn them back on" : "Turn them off"}
          </button>
        </>
      )}
    </p>
  );
}
