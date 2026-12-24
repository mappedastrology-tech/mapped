import type { Metadata } from "next";
import CourseView from "@/components/learn/CourseView";
import { ALL_COURSES, getCourse } from "@/lib/learn/registry";

// Pre-render every course. Required for the static export used by the
// Capacitor (iOS/Android) build, and a prerender win for the web build.
export function generateStaticParams() {
  return ALL_COURSES.map((c) => ({ courseId: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const course = getCourse((await params).courseId);
  return { title: course ? `${course.title} | Learn on Mapped` : "Learn | Mapped" };
}

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  return <CourseView courseId={courseId} />;
}
