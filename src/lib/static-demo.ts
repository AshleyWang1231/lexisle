/** GitHub Pages / static export demo (no API, no SQLite). */
export function isStaticDemo() {
  return process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
}

export function withBasePath(path: string) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  if (!path.startsWith("/")) return `${base}/${path}`;
  return `${base}${path}`;
}

/** Hard navigate — more reliable than soft router on static Pages export. */
export function go(path: string) {
  const withSlash = path.endsWith("/") || path.includes("?") ? path : `${path}/`;
  window.location.assign(withBasePath(withSlash));
}
