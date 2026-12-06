#!/usr/bin/env node
/**
 * Static GitHub Pages build: stash API routes (unsupported by `output: 'export'`),
 * build the client-only demo, then restore APIs for local/dev.
 */
import { copyFileSync, existsSync, renameSync, rmSync, writeFileSync } from "fs";
import { spawnSync } from "child_process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const api = join(root, "src/app/api");
const stash = join(root, ".api-stash");

function run(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
    shell: process.platform === "win32",
  });
  return r.status ?? 1;
}

function restore() {
  if (existsSync(stash)) {
    if (existsSync(api)) rmSync(api, { recursive: true, force: true });
    renameSync(stash, api);
  }
}

process.on("exit", restore);
process.on("SIGINT", () => {
  restore();
  process.exit(1);
});

if (existsSync(stash)) rmSync(stash, { recursive: true, force: true });
if (!existsSync(api)) {
  console.error("Missing src/app/api — cannot stash routes");
  process.exit(1);
}
renameSync(api, stash);

const env = {
  NEXT_PUBLIC_STATIC_DEMO: "1",
  NEXT_PUBLIC_BASE_PATH: "/lexisle",
};

let code = run("npx", ["prisma", "generate"], env);
if (code === 0) code = run("npx", ["next", "build"], env);

const out = join(root, "out");
if (code === 0 && existsSync(out)) {
  writeFileSync(join(out, ".nojekyll"), "");
  // ponytail: GH Pages serves 404.html for missing paths; soft-land on home
  const indexHtml = join(out, "index.html");
  if (existsSync(indexHtml)) copyFileSync(indexHtml, join(out, "404.html"));
}

restore();
process.exit(code);
