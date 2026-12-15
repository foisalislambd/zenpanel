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

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

/**
 * Validate a post-login return path: internal admin paths only, never the
 * login page itself or a protocol-relative / external URL.
 */
export function safeAdminNextPath(raw: string | null | undefined): string {
  if (!raw) return "/admin";
  let path: string;
  try {
    path = decodeURIComponent(raw);
  } catch {
    return "/admin";
  }
  if (!path.startsWith("/admin") || path.startsWith("//") || path.includes("\\")) {
    return "/admin";
  }
  const pathname = path.split(/[?#]/)[0];
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return "/admin";
  if (pathname === "/admin/login") return "/admin";
  return path;
}

/** Current location as a `?next=` value for the login redirect, if deep-linked. */
export function adminLoginHref(): string {
  if (typeof window === "undefined") return "/admin/login";
  const next = `${window.location.pathname}${window.location.search}`;
  return next === "/admin"
    ? "/admin/login"
    : `/admin/login?next=${encodeURIComponent(next)}`;
}

/** Validated `?next=` target from the current URL (login / guest guard). */
export function adminNextFromUrl(): string {
  if (typeof window === "undefined") return "/admin";
  return safeAdminNextPath(new URLSearchParams(window.location.search).get("next"));
}
