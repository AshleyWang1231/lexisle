import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const MEDIA = "/cursor/stores/bc-055cfdbd-fd94-4b76-a564-50dbcd0c2fa9/media";
const BASE = "http://localhost:3000";
fs.mkdirSync(MEDIA, { recursive: true });
fs.mkdirSync("/tmp/lexisle-vid", { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: "/tmp/lexisle-vid", size: { width: 1280, height: 720 } },
});
const page = await context.newPage();

await context.request.post(`${BASE}/api/auth/login`, { data: { role: "student" } });
await page.goto(`${BASE}/play/i1-l08/blend-wheel`, { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(4500); // spin + phoneme pulses
await page.screenshot({
  path: path.join(MEDIA, "lexisle-blend-wheel-juice.png"),
  fullPage: true,
});
console.log("shot", fs.statSync(path.join(MEDIA, "lexisle-blend-wheel-juice.png")).size);

// try tap a buoy if present
const canvas = page.locator("canvas").first();
await canvas.waitFor({ timeout: 10000 });
const box = await canvas.boundingBox();
if (box) {
  // tap middle-bottom buoy area
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.78);
  await page.waitForTimeout(800);
  await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.78);
  await page.waitForTimeout(800);
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.78);
  await page.waitForTimeout(1500);
}
await page.screenshot({
  path: path.join(MEDIA, "lexisle-blend-wheel-juice-play.png"),
  fullPage: true,
});

await context.close();
await browser.close();

const files = fs.readdirSync("/tmp/lexisle-vid").filter((f) => f.endsWith(".webm"));
const src = path.join("/tmp/lexisle-vid", files[0]);
const webm = path.join(MEDIA, "lexisle-blend-wheel-juice.webm");
fs.copyFileSync(src, webm);
execSync(
  `ffmpeg -y -i ${webm} -c:v libx264 -pix_fmt yuv420p ${path.join(MEDIA, "lexisle-blend-wheel-juice.mp4")}`,
  { stdio: "inherit" },
);
console.log(
  "mp4",
  fs.statSync(path.join(MEDIA, "lexisle-blend-wheel-juice.mp4")).size,
);
console.log("done");
