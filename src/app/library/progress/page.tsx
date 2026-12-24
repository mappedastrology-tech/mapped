import type { Metadata } from "next";
import ProgressDashboard from "@/components/learn/ProgressDashboard";

export const metadata: Metadata = { title: "Your progress | Learn on Mapped" };

export default function ProgressPage() {
  return <ProgressDashboard />;
}
