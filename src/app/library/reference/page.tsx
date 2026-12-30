import type { Metadata } from "next";
import LibraryIndex from "@/components/learn/LibraryIndex";

export const metadata: Metadata = {
  title: "Library — Mapped",
  description: "Look up any card, sign, crystal, herb, or oil — a searchable reference across every topic.",
};

export default function LibraryLookupPage() {
  return <LibraryIndex />;
}
