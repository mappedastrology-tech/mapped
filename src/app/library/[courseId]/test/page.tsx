import type { Metadata } from "next";
import FinalTestView from "@/components/learn/FinalTestView";
import { ALL_COURSES, getCourse } from "@/lib/learn/registry";

// Final test for every course — see the note in ../page.tsx.
export function generateStaticParams() {
  return ALL_COURSES.map((c) => ({ courseId: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const course = getCourse((await params).courseId);
  return { title: course ? `Final test | ${course.title}` : "Learn | Mapped" };
}

export default async function FinalTestPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  return <FinalTestView courseId={courseId} />;
}
