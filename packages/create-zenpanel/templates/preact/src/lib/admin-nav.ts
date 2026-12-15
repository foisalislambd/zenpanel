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
 * Validate a `?next=` redirect target: internal admin paths only.
 * Rejects protocol-relative, backslash, absolute and non-admin targets.
 */
export function safeAdminNext(next: string | null | undefined): string {
  if (!next) return "/admin";
  if (
    !next.startsWith("/admin") ||
    next.startsWith("//") ||
    next.includes("\\") ||
    next.includes("://")
  ) {
    return "/admin";
  }
  try {
    const url = new URL(next, "http://zenpanel.local");
    if (url.origin !== "http://zenpanel.local") return "/admin";
    if (url.pathname !== "/admin" && !url.pathname.startsWith("/admin/")) {
      return "/admin";
    }
    if (url.pathname === "/admin/login") return "/admin";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/admin";
  }
}
