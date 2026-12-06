import { getContentPack } from "@/lib/content";

export function generateStaticParams() {
  return getContentPack().lessons.map((l) => ({ lessonId: l.id }));
}

export default function LessonLayout({ children }: { children: React.ReactNode }) {
  return children;
}
