import { previewLogin, type PublicAdmin } from "@/lib/admin-api";
import {
  createContext,
  createSignal,
  useContext,
  type Accessor,
  type JSX,
} from "solid-js";

const STORAGE_KEY = "zenpanel-preview-admin";

type AdminAuthContextValue = {
  admin: Accessor<PublicAdmin | null>;
  loading: boolean;
  login: (username?: string) => Promise<void>;
  logout: () => void;
  /** Preview: update the signed-in admin's profile fields. */
  updateProfile: (patch: Partial<Pick<PublicAdmin, "username" | "email">>) => void;
};

const AdminAuthContext = createContext<AdminAuthContextValue>();

function isPublicAdmin(value: unknown): value is PublicAdmin {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" && v.id.length > 0 &&
    typeof v.username === "string" && v.username.length > 0 &&
    typeof v.email === "string" && v.email.length > 0 &&
    typeof v.role === "string" && v.role.length > 0 &&
    (typeof v.lastLoginAt === "string" || v.lastLoginAt === null) &&
    typeof v.createdAt === "string" && v.createdAt.length > 0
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

export function AdminAuthProvider(props: { children: JSX.Element }) {
  const [admin, setAdmin] = createSignal<PublicAdmin | null>(readStoredAdmin());

  async function login(username?: string) {
    const res = await previewLogin(username);
    setAdmin(res.admin);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(res.admin));
    } catch {
      // Ignore quota / private-mode failures - in-memory auth still works.
    }
  }

  function logout() {
    setAdmin(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function updateProfile(patch: Partial<Pick<PublicAdmin, "username" | "email">>) {
    const current = admin();
    if (!current) return;
    const next = { ...current, ...patch };
    setAdmin(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  const value: AdminAuthContextValue = { admin, loading: false, login, logout, updateProfile };

  return <AdminAuthContext.Provider value={value}>{props.children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
