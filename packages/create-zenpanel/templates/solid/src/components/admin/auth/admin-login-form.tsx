import { useAdminAuth } from "@/components/admin/auth/admin-auth-provider";
import { adminConfig } from "@/config/admin.config";
import { firstError, validateLogin, type FieldErrors } from "@/lib/admin-forms";
import { isExternalUrl, safeInternalPath } from "@/lib/admin-nav";
import { ArrowLeft, Eye, EyeOff, Lock, User } from "lucide-solid";
import { A, useNavigate, useSearchParams } from "@solidjs/router";
import { createSignal, Show } from "solid-js";

// Preview only: the demo account is enforced below, but never prefilled.
const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "admin";

const inputClass =
  "h-11 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 text-base text-gray-900 sm:text-sm transition placeholder:text-gray-500 focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const errorInputClass = "border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:border-error-500";

const backLinkClass =
  "inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200";

export function AdminLoginForm() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [showPassword, setShowPassword] = createSignal(false);
  const [submitting, setSubmitting] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  const [fieldErrors, setFieldErrors] = createSignal<FieldErrors<"username" | "password">>({});

  const siteUrl = adminConfig.brand.siteUrl || "/";

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (submitting()) return; // double-submit guard
    setError(null);
    const next = validateLogin(username(), password());
    setFieldErrors(next);
    const first = firstError(["username", "password"] as const, next);
    if (first) {
      document.getElementById(`admin-${first}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      if (username().trim() !== DEMO_USERNAME || password() !== DEMO_PASSWORD) {
        setError("Invalid username or password.");
        return;
      }
      await login(username().trim());
      navigate(safeInternalPath(typeof searchParams.next === "string" ? searchParams.next : null), {
        replace: true,
      });
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div class="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-16">
      <div class="mx-auto w-full max-w-[400px]">
        <Show
          when={isExternalUrl(siteUrl)}
          fallback={
            <A href={siteUrl} class={backLinkClass}>
              <ArrowLeft class="h-4 w-4" aria-hidden />
              Back to site
            </A>
          }
        >
          <a href={siteUrl} class={backLinkClass}>
            <ArrowLeft class="h-4 w-4" aria-hidden />
            Back to site
          </a>
        </Show>

        <div class="mt-8 lg:mt-10">
          <div class="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-base font-bold text-white lg:hidden">
            {adminConfig.brand.letter}
          </div>
          <h1 class="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-[1.75rem]">
            Sign in
          </h1>
        </div>

        <form onSubmit={handleSubmit} novalidate class="mt-8 space-y-5">
          <div>
            <label
              for="admin-username"
              class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Username
            </label>
            <div class="relative">
              <User aria-hidden class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="admin-username"
                type="text"
                autocomplete="username"
                placeholder="Enter username"
                value={username()}
                onInput={(e) => {
                  setUsername(e.currentTarget.value);
                  setError(null);
                  setFieldErrors((prev) => ({ ...prev, username: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors().username)}
                aria-describedby={fieldErrors().username ? "admin-username-error" : undefined}
                class={`${inputClass} ${fieldErrors().username ? errorInputClass : ""}`}
              />
            </div>
            <Show when={fieldErrors().username}>
              <p id="admin-username-error" class="mt-1.5 text-sm text-error-500">
                {fieldErrors().username}
              </p>
            </Show>
          </div>

          <div>
            <label
              for="admin-password"
              class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Password
            </label>
            <div class="relative">
              <Lock aria-hidden class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="admin-password"
                type={showPassword() ? "text" : "password"}
                autocomplete="current-password"
                placeholder="Enter password"
                value={password()}
                onInput={(e) => {
                  setPassword(e.currentTarget.value);
                  setError(null);
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors().password)}
                aria-describedby={fieldErrors().password ? "admin-password-error" : undefined}
                class={`${inputClass} pr-12 ${fieldErrors().password ? errorInputClass : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                class="absolute top-1/2 right-0.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-gray-300"
                aria-label={showPassword() ? "Hide password" : "Show password"}
              >
                <Show when={showPassword()} fallback={<Eye class="h-4 w-4" aria-hidden />}>
                  <EyeOff class="h-4 w-4" aria-hidden />
                </Show>
              </button>
            </div>
            <Show when={fieldErrors().password}>
              <p id="admin-password-error" class="mt-1.5 text-sm text-error-500">
                {fieldErrors().password}
              </p>
            </Show>
          </div>

          <Show when={error()}>
            <p
              class="rounded-lg border border-error-500/30 bg-error-50 px-3 py-2.5 text-sm text-error-500 dark:bg-error-500/10"
              role="alert"
            >
              {error()}
            </p>
          </Show>

          <button
            type="submit"
            disabled={submitting()}
            class="flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600 focus:ring-2 focus:ring-brand-500/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting() ? "Signing in…" : "Sign in to dashboard"}
          </button>
        </form>

        <p class="mt-8 rounded-lg border border-dashed border-gray-300 px-3 py-2.5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
          Preview only - sign in with username{" "}
          <strong class="font-semibold text-gray-700 dark:text-gray-200">admin</strong> and password{" "}
          <strong class="font-semibold text-gray-700 dark:text-gray-200">admin</strong>. No real authentication;
          connect your API before production use.
        </p>
      </div>
    </div>
  );
}
