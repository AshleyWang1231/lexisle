import { getContentPack } from "@/lib/content";

export function generateStaticParams() {
  const pack = getContentPack();
  const params: { lessonId: string; templateId: string }[] = [];
  for (const lesson of pack.lessons) {
    for (const game of lesson.games) {
      params.push({ lessonId: lesson.id, templateId: game.templateId });
    }
  }
  return params;
}

export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return children;
}
