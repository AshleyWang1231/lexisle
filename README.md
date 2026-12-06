# LexIsle

Original-IP structured literacy MVP: Harbor Check → Coral Cove & Shimmer Shoals → Phaser games → Pearls → Teacher Desk → SM-2 Pearl Practice.

## Quick start

```bash
npm install
npm run db:reset
npm run dev
```

Open http://localhost:3000

- **Play as student** — Harbor Check, island map, games, Pearl Practice, avatar
- **Open Teacher Desk** — progress table + CSV/paste word import

Demo accounts are seeded automatically (`student@lexisle.demo` / `teacher@lexisle.demo`) via cookie login — no password.

## Stack

Next.js App Router · TypeScript · Tailwind · Prisma + SQLite · Phaser 3

## Content

- Island 1 (Coral Cove): `content/packs/island-1-content-pack.json` — early letter sounds / CVC
- Island 2 (Shimmer Shoals): `content/packs/island-2-content-pack.json` — digraphs & blends

Open Island 2: sign in as student → **LexIsle map** → **Shimmer Shoals** (unlocks after Harbor Check or any Coral Cove lesson pass) → `/map/island-2`.

## IP

Original LexIsle brand, copy, word lists, and game titles only. No Nessy trademarks or assets.
