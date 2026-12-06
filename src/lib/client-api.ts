import { getContentPack } from "./content";
import {
  demoDueCards,
  demoGameComplete,
  demoHarborSubmit,
  demoImportWords,
  demoLogin,
  demoLogout,
  demoMap,
  demoMe,
  demoSaveAvatar,
  demoTeacherSummary,
  demoUnlock,
} from "./demo-store";
import { go, isStaticDemo, withBasePath } from "./static-demo";

export { go };

async function apiFetch(path: string, init?: RequestInit) {
  const res = await fetch(withBasePath(path), init);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function login(role: "student" | "teacher") {
  if (isStaticDemo()) {
    const user = demoLogin(role);
    return { ok: true, user };
  }
  const { ok, data } = await apiFetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  if (!ok) throw new Error(data.error || "Login failed");
  return data;
}

export async function logout() {
  if (isStaticDemo()) {
    demoLogout();
    return;
  }
  await apiFetch("/api/auth/login", { method: "DELETE" });
}

export async function fetchMe() {
  if (isStaticDemo()) return demoMe();
  const { data } = await apiFetch("/api/auth/me");
  return data;
}

export async function fetchContent(islandKey = "island-1") {
  if (isStaticDemo()) return getContentPack(islandKey);
  const { data } = await apiFetch(`/api/content?island=${encodeURIComponent(islandKey)}`);
  return data;
}

export async function fetchMap() {
  if (isStaticDemo()) return demoMap();
  const { ok, data, status } = await apiFetch("/api/course/map");
  if (!ok) return { error: data.error || "Failed", status };
  return data;
}

export async function fetchUnlock(lessonId: string) {
  if (isStaticDemo()) return demoUnlock(lessonId);
  const { data } = await apiFetch(`/api/course/unlock?lessonId=${encodeURIComponent(lessonId)}`);
  return data;
}

export async function completeGame(body: Record<string, unknown>) {
  if (isStaticDemo()) return demoGameComplete(body as Parameters<typeof demoGameComplete>[0]);
  const { data } = await apiFetch("/api/game/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data;
}

export async function submitHarbor(body: {
  track: string;
  results: { answer: string; correct: boolean; mapsToLesson: string }[];
  islandId?: string;
}) {
  if (isStaticDemo()) return demoHarborSubmit(body);
  const { data } = await apiFetch("/api/harbor/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data;
}

export async function fetchDue() {
  if (isStaticDemo()) return demoDueCards();
  const { data } = await apiFetch("/api/srs/due");
  return data;
}

export async function saveAvatar(avatarColor: string, avatarShape: string) {
  if (isStaticDemo()) return demoSaveAvatar(avatarColor, avatarShape);
  const { ok, data } = await apiFetch("/api/avatar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ avatarColor, avatarShape }),
  });
  return { ok, ...data };
}

export async function fetchTeacherSummary() {
  if (isStaticDemo()) return demoTeacherSummary();
  const { ok, data } = await apiFetch("/api/teacher/summary");
  if (!ok) throw new Error(data.error || "Failed");
  return data;
}

export async function importWords(payload: {
  text?: string;
  preview?: boolean;
  name?: string;
}) {
  if (isStaticDemo()) return demoImportWords(payload);
  const { ok, data } = await apiFetch("/api/import/words", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return { ok, ...data };
}
