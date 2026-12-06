import { getAllPacks } from "@/lib/content";

export function generateStaticParams() {
  return getAllPacks().map((p) => ({ islandId: p.island.id }));
}

export default function IslandMapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
