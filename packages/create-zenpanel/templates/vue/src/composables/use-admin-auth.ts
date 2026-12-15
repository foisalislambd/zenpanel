import { inject, provide, ref, type InjectionKey } from "vue";
import { previewLogin, type PublicAdmin } from "@/lib/admin-api";

const STORAGE_KEY = "zenpanel-preview-admin";

export type AdminAuthContext = {
  admin: PublicAdmin | null;
  loading: boolean;
  login: (username?: string) => Promise<void>;
  logout: () => void;
  /** Preview: update the signed-in admin's profile fields. */
  updateProfile: (patch: Partial<Pick<PublicAdmin, "username" | "email">>) => void;
};

export const AdminAuthKey: InjectionKey<AdminAuthContext> = Symbol("admin-auth");

function isPublicAdmin(value: unknown): value is PublicAdmin {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" && v.id !== "" &&
    typeof v.username === "string" && v.username !== "" &&
    typeof v.email === "string" && v.email !== "" &&
    typeof v.role === "string" && v.role !== "" &&
    (typeof v.lastLoginAt === "string" || v.lastLoginAt === null) &&
    typeof v.createdAt === "string"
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
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

export function provideAdminAuth() {
  const admin = ref<PublicAdmin | null>(readStoredAdmin());

  async function login(username?: string) {
    const res = await previewLogin(username);
    admin.value = res.admin;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(res.admin));
    } catch {
      // Ignore quota / private-mode failures - in-memory auth still works.
    }
  }

  function logout() {
    admin.value = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function updateProfile(patch: Partial<Pick<PublicAdmin, "username" | "email">>) {
    if (!admin.value) return;
    admin.value = { ...admin.value, ...patch };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(admin.value));
    } catch {
      // ignore
    }
  }

  const ctx: AdminAuthContext = {
    get admin() {
      return admin.value;
    },
    loading: false,
    login,
    logout,
    updateProfile,
  };

  provide(AdminAuthKey, ctx);
  return ctx;
}

export function useAdminAuth() {
  const ctx = inject(AdminAuthKey);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
