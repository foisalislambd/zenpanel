import { Injectable, signal } from '@angular/core';
import { previewLogin, type PublicAdmin } from '@/app/lib/admin-api';

const STORAGE_KEY = 'zenpanel-preview-admin';

function isPublicAdmin(value: unknown): value is PublicAdmin {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['id'] === 'string' &&
    v['id'] !== '' &&
    typeof v['username'] === 'string' &&
    v['username'] !== '' &&
    typeof v['email'] === 'string' &&
    v['email'] !== '' &&
    typeof v['role'] === 'string' &&
    v['role'] !== '' &&
    (typeof v['lastLoginAt'] === 'string' || v['lastLoginAt'] === null) &&
    typeof v['createdAt'] === 'string'
  );
}

function readStoredAdmin(): PublicAdmin | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isPublicAdmin(parsed)) return parsed;
    // Corrupt/foreign shape: drop it instead of trusting a cast.
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate a post-login `?next=` target: internal admin paths only.
 * Rejects absolute/protocol-relative URLs, backslashes and the login page
 * itself, so `?next=` can never become an open redirect.
 */
export function safeAdminNextUrl(value: string | null | undefined): string | null {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value) || /%2f|%5c/i.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value, 'http://zenpanel.invalid');
  } catch {
    return null;
  }
  if (url.origin !== 'http://zenpanel.invalid') return null;
  const path = url.pathname;
  if (path !== '/admin' && !path.startsWith('/admin/')) return null;
  if (path === '/admin/login' || path.startsWith('/admin/login/')) return null;
  return `${path}${url.search}${url.hash}`;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly admin = signal<PublicAdmin | null>(readStoredAdmin());

  async login(username?: string): Promise<void> {
    const res = await previewLogin(username);
    this.admin.set(res.admin);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(res.admin));
    } catch {
      // ignore
    }
  }

  /** Preview: update the signed-in admin's profile fields. */
  updateProfile(patch: Partial<Pick<PublicAdmin, 'username' | 'email'>>): void {
    const current = this.admin();
    if (!current) return;
    const next = { ...current, ...patch };
    this.admin.set(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  logout(): void {
    this.admin.set(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
