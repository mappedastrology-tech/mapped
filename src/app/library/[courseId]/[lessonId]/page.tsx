import type { Metadata } from "next";
import LessonView from "@/components/learn/LessonView";
import { ALL_COURSES, courseLessons, getCourse, getLesson } from "@/lib/learn/registry";

// Every lesson of every course — see the note in ../page.tsx.
export function generateStaticParams() {
  return ALL_COURSES.flatMap((c) =>
    courseLessons(c).map((l) => ({ courseId: c.id, lessonId: l.id })),
  );
}

// The lesson's own name, so tabs, history and screen readers can tell them apart.
export async function generateMetadata({ params }: { params: Promise<{ courseId: string; lessonId: string }> }): Promise<Metadata> {
  const { courseId, lessonId } = await params;
  const course = getCourse(courseId);
  const lesson = course && getLesson(course, lessonId);
  return { title: lesson ? `${lesson.title} | ${course.title}` : "Learn | Mapped" };
}

export default async function LessonPage({ params }: { params: Promise<{ courseId: string; lessonId: string }> }) {
  const { courseId, lessonId } = await params;
  return <LessonView courseId={courseId} lessonId={lessonId} />;
}
