import { getContext, setContext } from "svelte";
import { previewLogin, type PublicAdmin } from "@/lib/admin-api";

const STORAGE_KEY = "zenpanel-preview-admin";

export const ADMIN_AUTH_KEY = Symbol("admin-auth");

export type AdminAuthContext = ReturnType<typeof createAdminAuth>;

function isPublicAdmin(value: unknown): value is PublicAdmin {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    v.id.length > 0 &&
    typeof v.username === "string" &&
    v.username.length > 0 &&
    typeof v.email === "string" &&
    /^[^\s@]+@[^\s@]+$/.test(v.email) &&
    typeof v.role === "string" &&
    v.role.length > 0 &&
    (typeof v.lastLoginAt === "string" || v.lastLoginAt === null) &&
    typeof v.createdAt === "string" &&
    !Number.isNaN(Date.parse(v.createdAt))
  );
}

function readStoredAdmin(): PublicAdmin | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPublicAdmin(parsed)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createAdminAuth() {
  let admin = $state<PublicAdmin | null>(readStoredAdmin());

  async function login(username?: string) {
    const res = await previewLogin(username);
    admin = res.admin;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(res.admin));
    } catch {
      // Ignore quota / private-mode failures - in-memory auth still works.
    }
  }

  function logout() {
    admin = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  /** Preview: update the signed-in admin's profile fields. */
  function updateProfile(patch: Partial<Pick<PublicAdmin, "username" | "email">>) {
    if (!admin) return;
    admin = { ...admin, ...patch };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(admin));
    } catch {
      // ignore
    }
  }

  const ctx = {
    get admin() {
      return admin;
    },
    loading: false,
    login,
    logout,
    updateProfile,
  };

  setContext(ADMIN_AUTH_KEY, ctx);
  return ctx;
}

export function useAdminAuth() {
  const ctx = getContext<AdminAuthContext>(ADMIN_AUTH_KEY);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
