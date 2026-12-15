import { adminNavItems, type AdminNavItem } from "@/config/admin.config";

/** Strip trailing slashes so `/admin/` matches `/admin`. */
export function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.replace(/\/+$/, "");
  }
  return pathname;
}

function matchesSection(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`);
}

/** Longest href first so `/admin/foo` does not match `/admin/foo-bar` incorrectly. */
export function matchAdminNavItem(pathname: string): AdminNavItem | undefined {
  const path = normalizePathname(pathname);
  const sorted = [...adminNavItems].sort((a, b) => b.href.length - a.href.length);

  return sorted.find((item) =>
    item.href === "/admin" ? path === "/admin" : matchesSection(path, item.href),
  );
}

export function isAdminNavActive(pathname: string, href: string) {
  const path = normalizePathname(pathname);
  return href === "/admin" ? path === "/admin" : matchesSection(path, href);
}

/**
 * Validate a `?next=` return target: internal admin paths only.
 * Rejects absolute/protocol-relative URLs, backslashes and the login page
 * itself (redirect loop). Falls back to the dashboard.
 */
export function safeInternalPath(value: string | null | undefined, fallback = "/admin"): string {
  if (!value || typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const url = new URL(value, "http://zenpanel.invalid");
    const path = normalizePathname(url.pathname);
    if (path !== "/admin" && !path.startsWith("/admin/")) return fallback;
    if (path === "/admin/login") return fallback;
    return `${path}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}
