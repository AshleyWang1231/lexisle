import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const MEDIA = "/cursor/stores/bc-055cfdbd-fd94-4b76-a564-50dbcd0c2fa9/media";
const BASE = "http://localhost:3000";

fs.mkdirSync(MEDIA, { recursive: true });

async function shot(page, name) {
  const file = path.join(MEDIA, name);
  await page.screenshot({ path: file, fullPage: true });
  const size = fs.statSync(file).size;
  console.log(`saved ${file} (${size} bytes)`);
  if (size < 1000) throw new Error(`screenshot too small: ${file}`);
}

async function login(context, role) {
  const res = await context.request.post(`${BASE}/api/auth/login`, {
    data: { role },
  });
  if (!res.ok()) throw new Error(`login ${role} failed: ${res.status()}`);
}

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
});
const page = await context.newPage();

await login(context, "student");

// Unlock Island 2 via Harbor Check (Island 1)
await context.request.post(`${BASE}/api/harbor/submit`, {
  data: {
    track: "reading",
    islandId: "island-1",
    results: [{ answer: "cat", correct: true, mapsToLesson: "i1-l03" }],
  },
});
await context.request.post(`${BASE}/api/harbor/submit`, {
  data: {
    track: "spelling",
    islandId: "island-1",
    results: [{ answer: "sat", correct: true, mapsToLesson: "i1-l01" }],
  },
});

await page.goto(`${BASE}/map`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.getByRole("heading", { name: /LexIsle map/i }).waitFor({ timeout: 15000 });
await page.waitForTimeout(600);
await shot(page, "lexisle-world-map.png");

await page.goto(`${BASE}/map/island-2`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.getByRole("heading", { name: "Shimmer Shoals", exact: true }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
await shot(page, "lexisle-island2-map.png");

await page.goto(`${BASE}/play/i2-l01/blend-wheel`, {
  waitUntil: "domcontentloaded",
  timeout: 30000,
});
await page.waitForTimeout(3500);
await shot(page, "lexisle-island2-game.png");

await browser.close();

for (const f of ["lexisle-island2-map.png", "lexisle-island2-game.png"]) {
  const p = path.join(MEDIA, f);
  if (!fs.existsSync(p) || fs.statSync(p).size < 1000) {
    throw new Error(`missing/empty ${p}`);
  }
  console.log("OK", p, fs.statSync(p).size);
}
console.log("island 2 screenshots present");
