import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pull a free tarot card — Mapped",
  description: "Pick one of three face-down cards and read what it means in plain words. Free, with no account needed.",
  alternates: { canonical: "/tarot-pull" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
