# LexIsle

Original-IP structured literacy MVP: Harbor Check → Tidechoir Cay (Island 6) long-vowel / pattern / affix lessons → Phaser games → Pearls → Teacher Desk → SM-2 Pearl Practice.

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

Active course: Island 6 **Tidechoir Cay** — `content/packs/island-6-content-pack.json` (10 stages aligned to mid-phonics long vowels → patterns → soft c/g → suffixes → tricky words + Harbor Check). Island 1 pack remains at `content/packs/island-1-content-pack.json`.

## IP

Original LexIsle brand, copy, word lists, and game titles only. No Nessy trademarks or assets.
