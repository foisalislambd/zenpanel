import { BASE_PATH, withBase } from "./config.js";

const STORAGE_KEY = "zenpanel-preview-admin";
const ADMIN_ACCOUNT_CREATED_AT = "2024-01-15T10:00:00.000Z";

/** Validate the stored preview session; corrupted storage never authenticates. */
function validAdmin(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    typeof value.username === "string" &&
    value.username.trim().length >= 1 &&
    value.username.length <= 64 &&
    value.role === "admin" &&
    (value.email === undefined || typeof value.email === "string")
  );
}

export function getAdmin() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!validAdmin(parsed)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function login(username = "admin") {
  const name = username.trim() || "admin";
  const admin = {
    id: "admin-1",
    username: name,
    email: `${name}@example.com`,
    role: "admin",
    lastLoginAt: new Date().toISOString(),
    createdAt: ADMIN_ACCOUNT_CREATED_AT,
  };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(admin));
  } catch {
    // Private mode / quota
  }
  return admin;
}

/** Preview: update the signed-in admin's profile fields (strings only). */
export function updateProfile(patch) {
  const current = getAdmin();
  if (!current) return null;
  const clean = {};
  for (const key of ["username", "email"]) {
    if (typeof patch?.[key] === "string" && patch[key].trim()) clean[key] = patch[key].trim();
  }
  const next = { ...current, ...clean };
  if (!validAdmin(next)) return current;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function logout() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Safe same-origin return path from `?next=`, or null (no open redirects). */
export function safeNextPath() {
  try {
    const next = new URLSearchParams(window.location.search).get("next");
    if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
    const url = new URL(next, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    if (url.pathname === withBase("/admin/login")) return null;
    if (BASE_PATH && url.pathname !== BASE_PATH && !url.pathname.startsWith(`${BASE_PATH}/`)) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

export function requireAuth() {
  const admin = getAdmin();
  if (!admin) {
    const here = window.location.pathname + window.location.search;
    const loginPath = withBase("/admin/login");
    const next = here && here !== loginPath ? `?next=${encodeURIComponent(here)}` : "";
    window.location.replace(`${loginPath}${next}`);
    return null;
  }
  return admin;
}

export function requireGuest() {
  if (getAdmin()) {
    window.location.replace(safeNextPath() ?? withBase("/admin"));
    return false;
  }
  return true;
}
