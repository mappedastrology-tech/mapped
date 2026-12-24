import type { Metadata } from "next";

// Preview pictures only; removed before the saved-readings build goes live.
export const metadata: Metadata = { title: "Readings preview", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
