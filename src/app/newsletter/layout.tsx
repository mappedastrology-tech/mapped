import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mapped Weekly, by email — Mapped",
  description: "A weekly email about what's happening in the sky, what it means for you, and which days it peaks. Free.",
  alternates: { canonical: "/newsletter" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
