export function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.replace(/\/+$/, "");
  }
  return pathname;
}

export type NavigateOptions = {
  replace?: boolean;
};

export type AdminRouteId =
  | "home"
  | "admin-login"
  | "admin-dashboard"
  | "admin-projects"
  | "admin-services"
  | "admin-service-orders"
  | "admin-transactions"
  | "admin-payments"
  | "admin-blog"
  | "admin-products"
  | "admin-categories"
  | "admin-messages"
  | "admin-newsletter"
  | "admin-users"
  | "admin-settings"
  | "admin-not-found"
  | "not-found";

export type MatchedRoute = {
  id: AdminRouteId;
  pathname: string;
};

const ADMIN_ROUTES: Record<string, AdminRouteId> = {
  "/admin": "admin-dashboard",
  "/admin/login": "admin-login",
  "/admin/projects": "admin-projects",
  "/admin/services": "admin-services",
  "/admin/service-orders": "admin-service-orders",
  "/admin/transactions": "admin-transactions",
  "/admin/payments": "admin-payments",
  "/admin/blog": "admin-blog",
  "/admin/products": "admin-products",
  "/admin/categories": "admin-categories",
  "/admin/messages": "admin-messages",
  "/admin/newsletter": "admin-newsletter",
  "/admin/users": "admin-users",
  "/admin/settings": "admin-settings",
};

/** Segment-boundary check: `/admin` and `/admin/...` match, `/administrator` does not. */
export function isAdminPath(pathname: string): boolean {
  const path = normalizePath(pathname);
  return path === "/admin" || path.startsWith("/admin/");
}

export function matchRoute(pathname: string): MatchedRoute {
  const path = normalizePath(pathname);
  if (path === "/") return { id: "home", pathname: path };
  if (isAdminPath(path)) {
    const id = ADMIN_ROUTES[path] ?? "admin-not-found";
    return { id, pathname: path };
  }
  return { id: "not-found", pathname: path };
}

export function isAdminRoute(pathname: string): boolean {
  return isAdminPath(pathname);
}

export function isAdminAuthRoute(pathname: string): boolean {
  return normalizePath(pathname) === "/admin/login";
}

export function isAdminDashboardRoute(pathname: string): boolean {
  const path = normalizePath(pathname);
  return isAdminPath(path) && path !== "/admin/login";
}


/**
 * Validate a `?next=` return target: internal admin paths only.
 * Rejects absolute/protocol-relative URLs, backslashes and the login page itself.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/admin"): string {
  if (!raw) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return fallback;
  }
  if (
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    decoded.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(decoded)
  ) {
    return fallback;
  }
  const url = new URL(decoded, "http://zenpanel.invalid");
  if (!isAdminPath(url.pathname) || url.pathname === "/admin/login") return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}

let internalHistoryDepth = 0;

/** True when in-app navigation created a history entry to go back to. */
export function canGoBack(): boolean {
  return internalHistoryDepth > 0;
}

let pathname = $state(
  typeof window !== "undefined" ? normalizePath(window.location.pathname) : "/",
);
let search = $state(typeof window !== "undefined" ? window.location.search : "");

function syncFromLocation() {
  pathname = normalizePath(window.location.pathname);
  search = window.location.search;
}

export function getPathname() {
  return pathname;
}

/** Navigate to a path (query string and hash allowed). */
export function navigate(path: string, options: NavigateOptions = {}) {
  const url = new URL(path, window.location.href);
  const next = `${url.pathname}${url.search}${url.hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== next) {
    if (options.replace) window.history.replaceState({}, "", next);
    else {
      window.history.pushState({}, "", next);
      internalHistoryDepth += 1;
    }
  }
  syncFromLocation();
}

/** Current query string as URLSearchParams (reactive). */
export function getSearchParams() {
  return new URLSearchParams(search);
}

/** Replace the query string, keeping the current path. */
export function setSearchParams(params: Record<string, string> | URLSearchParams, options: NavigateOptions = { replace: true }) {
  const qs = new URLSearchParams(params).toString();
  navigate(`${window.location.pathname}${qs ? `?${qs}` : ""}`, options);
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", syncFromLocation);
}

export function usePathname() {
  return {
    get current() {
      return pathname;
    },
    get route() {
      return matchRoute(pathname);
    },
    get search() {
      return search;
    },
  };
}
