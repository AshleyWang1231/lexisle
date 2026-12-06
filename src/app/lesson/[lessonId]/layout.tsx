import { getAllPacks } from "@/lib/content";

export function generateStaticParams() {
  return getAllPacks().flatMap((p) => p.lessons.map((l) => ({ lessonId: l.id })));
}

export default function LessonLayout({ children }: { children: React.ReactNode }) {
  return children;
}
