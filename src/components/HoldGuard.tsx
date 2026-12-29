"use client";

import { useHoldGuard } from "@/lib/holdStill";

/** Mounted once at the root. See lib/holdStill. */
export default function HoldGuard() {
  useHoldGuard();
  return null;
}
