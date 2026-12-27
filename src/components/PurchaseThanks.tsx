"use client";

/**
 * Says a plan is on, when someone comes back from paying for it.
 *
 * Stripe returns them to /home?upgraded=true and nothing on the page said a
 * word about it, so the only way to know a payment had worked was to go looking
 * in Account. It waits for the plan itself rather than trusting the address.
 */

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTier } from "@/components/TierProvider";
import { useToast } from "@/components/Toast";
import { TIERS } from "@/lib/tier";

const TRIES = 8;

export default function PurchaseThanks() {
  const path = usePathname();
  const router = useRouter();
  const { realTier, trialDaysLeft, hasSubscription, refreshTier } = useTier();
  const { toast } = useToast();
  const tries = useRef(0);

  const waiting = typeof window !== "undefined" && path?.startsWith("/home")
    && new URLSearchParams(window.location.search).get("upgraded") === "true";

  useEffect(() => {
    if (!waiting) return;
    if (hasSubscription && realTier !== "free") {
      toast.success(`You’re on ${TIERS[realTier].name} now. Thank you.`);
      router.replace("/home");
      return;
    }
    if (tries.current >= TRIES) {
      toast.info("If you’ve just paid, your plan can take a minute to switch on.");
      router.replace("/home");
      return;
    }
    const timer = setTimeout(() => { tries.current += 1; void refreshTier(); }, 2_000);
    return () => clearTimeout(timer);
  // refreshTier changes on every render of the provider; each try causes one.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, realTier, hasSubscription, trialDaysLeft, refreshTier]);

  return null;
}
