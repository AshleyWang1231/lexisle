import Link from "next/link";

export function Shell({
  children,
  pearls,
  name,
  role,
}: {
  children: React.ReactNode;
  pearls?: number;
  name?: string | null;
  role?: string | null;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-teal-900/10 bg-white/50 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="font-display text-2xl tracking-tight text-teal-950">
            LexIsle
          </Link>
          <nav className="flex flex-wrap items-center gap-3 text-sm text-teal-900">
            {role === "student" && (
              <>
                <Link href="/map">Island map</Link>
                <Link href="/harbor-check">Harbor Check</Link>
                <Link href="/practice">Pearl Practice</Link>
                <Link href="/avatar">Avatar</Link>
              </>
            )}
            {(role === "teacher" || role === "parent") && (
              <>
                <Link href="/desk">Teacher Desk</Link>
                <Link href="/import">Import words</Link>
              </>
            )}
            {name && (
              <span className="rounded-full bg-sand-100 px-3 py-1 text-teal-950">
                {name}
                {typeof pearls === "number" ? ` · ${pearls} pearls` : ""}
              </span>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
