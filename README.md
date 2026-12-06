# LexIsle

Original-IP structured literacy MVP: Harbor Check → Coral Cove lessons → Phaser games → Pearls → Teacher Desk → SM-2 Pearl Practice.

## Quick start (local, full stack)

```bash
npm install
npm run db:reset
npm run dev
```

Open http://localhost:3000

- **Play as student** — Harbor Check, island map, games, Pearl Practice, avatar
- **Open Teacher Desk** — progress table + CSV/paste word import

Demo accounts are seeded automatically (`student@lexisle.demo` / `teacher@lexisle.demo`) via cookie login — no password.

## GitHub Pages preview (static demo)

Live URL (after Actions deploy + Pages enabled):

**https://ashleywang1231.github.io/lexisle/**

### How to play on the preview

1. Open the URL above.
2. Click **Play Island 1** (demo login, no password).
3. On the **Coral Cove** map, enter **Stage 1** (or Harbor Check first).
4. Play required games (≥ 8/10) to unlock the next stage.

**Island 6** is not on this branch — only Island 1 (Coral Cove) is in the preview.

Progress is stored in the browser (`localStorage`). No secrets or SQLite on Pages.

### Enable Pages once (repo admin)

1. Repo **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Merge/push this branch (or run the **Deploy GitHub Pages** workflow). Wait for the green deploy.
4. Open https://ashleywang1231.github.io/lexisle/

Local static build check:

```bash
npm run build:pages
npx serve out
```

## Stack

Next.js App Router · TypeScript · Tailwind · Prisma + SQLite · Phaser 3  
Static Pages build: `output: 'export'` + client-side demo store (API routes stashed at build time).

## Content

Island 1 pack: `content/packs/island-1-content-pack.json` (10 lessons + Harbor Check items).

## IP

Original LexIsle brand, copy, word lists, and game titles only. No Nessy trademarks or assets.
