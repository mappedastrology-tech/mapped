import type { Metadata } from "next";
import { shareAs } from "@/lib/shareImage";

export const metadata: Metadata = {
  title: "Pull a free tarot card — Mapped",
  description: "Pick one of three face-down cards and read what it means. Free, with no account needed.",
  alternates: { canonical: "/tarot-pull" },
  ...shareAs("page", "tarot-pull", "Pull a free tarot card", "Pick one of three face-down cards and read what it means. Free, with no account needed."),
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
