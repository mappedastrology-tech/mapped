import type { Metadata } from "next";
import ReviewSession from "@/components/learn/ReviewSession";

export const metadata: Metadata = { title: "Daily review | Learn on Mapped" };

export default function ReviewPage() {
  return <ReviewSession />;
}
