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

await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.getByRole("button", { name: /Play as student/i }).waitFor({ timeout: 15000 });
await shot(page, "lexisle-home.png");

await login(context, "student");

await page.goto(`${BASE}/harbor-check`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.getByRole("heading", { name: /Harbor Check/i }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
await shot(page, "lexisle-harbor-check.png");

await context.request.post(`${BASE}/api/harbor/submit`, {
  data: {
    track: "reading",
    results: [
      { answer: "cat", correct: false, mapsToLesson: "i1-l03" },
      { answer: "sat", correct: true, mapsToLesson: "i1-l01" },
      { answer: "map", correct: false, mapsToLesson: "i1-l02" },
    ],
  },
});
await context.request.post(`${BASE}/api/harbor/submit`, {
  data: {
    track: "spelling",
    results: [
      { answer: "pin", correct: false, mapsToLesson: "i1-l02" },
      { answer: "dog", correct: false, mapsToLesson: "i1-l03" },
      { answer: "the", correct: false, mapsToLesson: "i1-l09" },
    ],
  },
});

await page.goto(`${BASE}/map`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.locator("h1.font-display").filter({ hasText: "Coral Cove" }).waitFor({ timeout: 15000 });
await page.waitForTimeout(800);
await shot(page, "lexisle-map.png");

await page.goto(`${BASE}/play/i1-l03/blend-wheel`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(3500);
await shot(page, "lexisle-game.png");

await login(context, "teacher");
await page.goto(`${BASE}/desk`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.getByRole("heading", { name: /Teacher Desk/i }).waitFor({ timeout: 15000 });
await page.waitForTimeout(1000);
await shot(page, "lexisle-desk.png");

await browser.close();

const required = [
  "lexisle-harbor-check.png",
  "lexisle-map.png",
  "lexisle-game.png",
  "lexisle-desk.png",
];
for (const f of required) {
  const p = path.join(MEDIA, f);
  if (!fs.existsSync(p) || fs.statSync(p).size < 1000) {
    throw new Error(`missing/empty ${p}`);
  }
  console.log("OK", p, fs.statSync(p).size);
}
console.log("all required screenshots present");
