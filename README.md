# LexIsle

Original-IP structured literacy MVP: Harbor Check → island maps → Phaser games → Pearls → Teacher Desk → SM-2 Pearl Practice.

## Quick start (local, full stack)

```bash
npm install
npm run db:reset
npm run dev
```

Open http://localhost:3000

- **Play Island 1 / 2 / 6** — Coral Cove, Shimmer Shoals, Tidechoir Cay
- **Open Teacher Desk** — progress table + CSV/paste word import

Demo accounts are seeded automatically (`student@lexisle.demo` / `teacher@lexisle.demo`) via cookie login — no password.

## GitHub Pages preview (static demo)

**https://ashleywang1231.github.io/lexisle/**

### How to play

1. Open the URL.
2. Click **Play Island 1**, **Play Island 2**, or **Play Island 6**.
3. Enter **Stage 1** on that island’s map (or Harbor Check).
4. Play required games (≥ 8/10) to unlock the next stage.

Progress is stored in the browser (`localStorage`). No secrets or SQLite on Pages.

### Enable Pages once (repo admin)

1. Repo **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push `main` (or run **Deploy GitHub Pages**). Wait for green deploy.

Local static build check:

```bash
npm run build:pages
npx serve out
```

## Stack

Next.js App Router · TypeScript · Tailwind · Prisma + SQLite · Phaser 3  
Static Pages build: `output: 'export'` + client-side demo store (API routes stashed at build time).

## Content

- Island 1: `content/packs/island-1-content-pack.json` — Coral Cove
- Island 2: `content/packs/island-2-content-pack.json` — Shimmer Shoals (digraphs & blends)
- Island 6: `content/packs/island-6-content-pack.json` — Tidechoir Cay (long vowels / patterns / affixes, pedagogy aligned to mid-phonics skills 71–80)

Check Island 6 pack: `npm run check:island6`

## IP

Original LexIsle brand, copy, word lists, and game titles only. No Nessy trademarks or assets.
