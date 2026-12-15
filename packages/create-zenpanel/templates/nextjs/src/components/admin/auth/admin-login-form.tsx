"use client";

import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { adminConfig } from "@/config/admin.config";
import { adminNextFromUrl, isExternalUrl } from "@/lib/admin-nav";
import { ArrowLeft, Eye, EyeOff, Lock, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

// Preview credentials. Only the demo build prefills/hints them
// (adminConfig.previewLogin.prefillDemoCredentials); templates start empty.
const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "admin";
const PREFILL = adminConfig.previewLogin.prefillDemoCredentials;

const inputClass =
  "h-11 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 text-base text-gray-900 transition placeholder:text-gray-500 focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 focus:outline-none sm:text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const errorInputClass = "border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:border-error-500";

const backLinkClass =
  "inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200";

export function AdminLoginForm() {
  const { login } = useAdminAuth();
  const router = useRouter();
  const [username, setUsername] = useState(PREFILL ? DEMO_USERNAME : "");
  const [password, setPassword] = useState(PREFILL ? DEMO_PASSWORD : "");
  const submittingRef = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  const siteUrl = adminConfig.brand.siteUrl || "/";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    const nextErrors: typeof fieldErrors = {};
    if (!username.trim()) nextErrors.username = "Enter your username.";
    if (!password) nextErrors.password = "Enter your password.";
    setFieldErrors(nextErrors);
    if (nextErrors.username || nextErrors.password) {
      document.getElementById(nextErrors.username ? "admin-username" : "admin-password")?.focus();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);

    try {
      if (username.trim().toLowerCase() !== DEMO_USERNAME || password !== DEMO_PASSWORD) {
        setError(
          PREFILL
            ? "Invalid credentials. Use admin / admin for the preview."
            : "Invalid username or password.",
        );
        return;
      }
      await login(username.trim() || DEMO_USERNAME);
      router.replace(adminNextFromUrl());
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-16">
      <div className="mx-auto w-full max-w-[400px]">
        {isExternalUrl(siteUrl) ? (
          <a href={siteUrl} className={backLinkClass}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to site
          </a>
        ) : (
          <Link href={siteUrl} className={backLinkClass}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to site
          </Link>
        )}

        <div className="mt-8 lg:mt-10">
          <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-base font-bold text-white lg:hidden">
            {adminConfig.brand.letter}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-[1.75rem]">
            Sign in
          </h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="admin-username"
              className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Username
            </label>
            <div className="relative">
              <User aria-hidden className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                placeholder="Enter username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(null); setFieldErrors((f) => ({ ...f, username: undefined })); }}
                aria-invalid={Boolean(fieldErrors.username)}
                aria-describedby={fieldErrors.username ? "admin-username-error" : undefined}
                className={`${inputClass} ${fieldErrors.username ? errorInputClass : ""}`}
              />
            </div>
            {fieldErrors.username && (
              <p id="admin-username-error" className="mt-1.5 text-sm text-error-500">
                {fieldErrors.username}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Password
            </label>
            <div className="relative">
              <Lock aria-hidden className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); setFieldErrors((f) => ({ ...f, password: undefined })); }}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "admin-password-error" : undefined}
                className={`${inputClass} pr-11 ${fieldErrors.password ? errorInputClass : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-gray-300"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id="admin-password-error" className="mt-1.5 text-sm text-error-500">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-error-500/30 bg-error-50 px-3 py-2.5 text-sm text-error-500 dark:bg-error-500/10" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600 focus:ring-2 focus:ring-brand-500/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in to dashboard"}
          </button>
        </form>

        {PREFILL && (
          <p className="mt-8 rounded-lg border border-dashed border-gray-300 px-3 py-2.5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
            Demo preview - sign in with <strong className="font-semibold text-gray-700 dark:text-gray-200">admin</strong> /{" "}
            <strong className="font-semibold text-gray-700 dark:text-gray-200">admin</strong>. No real authentication.
          </p>
        )}
      </div>
    </div>
  );
}
