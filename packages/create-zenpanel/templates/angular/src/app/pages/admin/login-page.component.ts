import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { adminConfig } from '@/app/core/admin.config';
import { AuthService, safeAdminNextUrl } from '@/app/core/auth.service';
import { ThemeService } from '@/app/core/theme.service';
import { isExternalUrl } from '@/app/core/admin-nav';
import { IconComponent } from '@/app/shared/icon.component';
import { firstError, validateLogin, type FieldErrors } from '@/app/lib/admin-forms';

// Preview credentials (shown in the hint below, never prefilled).
// Replace this whole check with your real auth API before production.
const DEMO_USERNAME = 'admin';
const DEMO_PASSWORD = 'admin';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    <main class="admin-shell relative grid min-h-dvh w-full bg-white lg:grid-cols-2 dark:bg-gray-950">
      <div class="absolute top-4 right-4 z-10 sm:top-6 sm:right-6">
        <button
          type="button"
          class="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300"
          [attr.aria-label]="
            theme.theme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          "
          (click)="theme.toggle()"
        >
          <app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" [size]="20" />
        </button>
      </div>

      <div class="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-16">
        <div class="mx-auto w-full max-w-[400px]">
          @if (externalSite) {
            <a
              [href]="siteUrl"
              class="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400"
            >
              <app-icon name="arrow-left" [size]="16" />
              Back to site
            </a>
          } @else {
            <a
              routerLink="/"
              class="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400"
            >
              <app-icon name="arrow-left" [size]="16" />
              Back to site
            </a>
          }

          <div class="mt-8 lg:mt-10">
            <div
              class="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-base font-bold text-white lg:hidden"
            >
              {{ brand.letter }}
            </div>
            <h1 class="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-[1.75rem]">
              Sign in
            </h1>
          </div>

          <form class="mt-8 space-y-5" novalidate (ngSubmit)="onSubmit()">
            <div>
              <label for="admin-username" class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >Username</label
              >
              <div class="relative">
                <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-500">
                  <app-icon name="user" [size]="16" />
                </span>
                <input
                  id="admin-username"
                  name="username"
                  type="text"
                  autocomplete="username"
                  placeholder="Enter username"
                  [ngModel]="username" (ngModelChange)="setUsername($event)"
                  [attr.aria-invalid]="!!fieldErrors().username"
                  [attr.aria-describedby]="fieldErrors().username ? 'admin-username-error' : null"
                  [class.!border-error-500]="!!fieldErrors().username"
                  class="h-11 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 text-base text-gray-900 sm:text-sm placeholder:text-gray-500 focus:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              @if (fieldErrors().username) {
                <p id="admin-username-error" class="mt-1.5 text-sm text-error-500">{{ fieldErrors().username }}</p>
              }
            </div>

            <div>
              <label for="admin-password" class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >Password</label
              >
              <div class="relative">
                <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-500">
                  <app-icon name="lock" [size]="16" />
                </span>
                <input
                  id="admin-password"
                  name="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Enter password"
                  [ngModel]="password" (ngModelChange)="setPassword($event)"
                  [attr.aria-invalid]="!!fieldErrors().password"
                  [attr.aria-describedby]="fieldErrors().password ? 'admin-password-error' : null"
                  [class.!border-error-500]="!!fieldErrors().password"
                  class="h-11 w-full rounded-lg border border-gray-200 bg-white py-2 pr-11 pl-10 text-base text-gray-900 sm:text-sm placeholder:text-gray-500 focus:border-brand-400 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  class="absolute top-1/2 right-0.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  (click)="showPassword.set(!showPassword())"
                >
                  <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="16" />
                </button>
              </div>
              @if (fieldErrors().password) {
                <p id="admin-password-error" class="mt-1.5 text-sm text-error-500">{{ fieldErrors().password }}</p>
              }
            </div>

            @if (error()) {
              <p
                class="rounded-lg border border-error-500/30 bg-error-50 px-3 py-2.5 text-sm text-error-500 dark:bg-error-500/10"
                role="alert"
              >
                {{ error() }}
              </p>
            }

            <button
              type="submit"
              class="inline-flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
              [disabled]="submitting()"
            >
              {{ submitting() ? 'Signing in…' : 'Sign in to dashboard' }}
            </button>
          </form>

          <p
            class="mt-8 rounded-lg border border-dashed border-gray-300 px-3 py-2.5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400"
          >
            Preview only - sign in with <strong class="font-semibold text-gray-700 dark:text-gray-200">admin</strong> /
            <strong class="font-semibold text-gray-700 dark:text-gray-200">admin</strong>. No real authentication;
            connect your auth API before production.
          </p>
        </div>
      </div>

      <aside
        class="relative hidden min-h-dvh flex-col items-center justify-center overflow-hidden bg-brand-600 px-8 py-12 text-center sm:px-10 lg:flex"
      >
        <div class="relative z-10 w-full max-w-md">
          <div
            class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-xl font-bold text-brand-600 sm:h-16 sm:w-16 sm:text-2xl"
          >
            {{ brand.letter }}
          </div>
          <h2 class="mt-6 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {{ brand.name }}
          </h2>
          <p class="mt-3 text-sm leading-relaxed text-brand-50 sm:text-base">
            {{ brand.loginDescription }}
          </p>
          <ul class="mx-auto mt-8 w-fit space-y-3 text-left text-sm text-brand-50">
            @for (item of brand.loginFeatures; track item) {
              <li class="flex items-center gap-3">
                <span
                  class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs text-white"
                  aria-hidden="true">✓</span
                >
                {{ item }}
              </li>
            }
          </ul>
        </div>
      </aside>
    </main>
  `,
})
export class LoginPageComponent {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly brand = adminConfig.brand;
  readonly siteUrl = this.brand.siteUrl || '/';
  readonly externalSite = isExternalUrl(this.siteUrl);

  username = '';
  password = '';
  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<FieldErrors<'username' | 'password'>>({});

  setUsername(value: string): void {
    this.username = value;
    this.error.set(null);
    this.fieldErrors.update((e) => ({ ...e, username: undefined }));
  }

  setPassword(value: string): void {
    this.password = value;
    this.error.set(null);
    this.fieldErrors.update((e) => ({ ...e, password: undefined }));
  }

  async onSubmit(): Promise<void> {
    if (this.submitting()) return;
    this.error.set(null);
    const next = validateLogin(this.username, this.password);
    this.fieldErrors.set(next);
    const first = firstError(['username', 'password'] as const, next);
    if (first) {
      document.getElementById(`admin-${first}`)?.focus();
      return;
    }
    this.submitting.set(true);
    try {
      if (this.username.trim() !== DEMO_USERNAME || this.password !== DEMO_PASSWORD) {
        // Generic on purpose: never reveal which field was wrong.
        this.error.set('Invalid username or password.');
        return;
      }
      await this.auth.login(this.username.trim());
      const next = safeAdminNextUrl(this.route.snapshot.queryParamMap.get('next')) ?? '/admin';
      await this.router.navigateByUrl(next, { replaceUrl: true });
    } finally {
      this.submitting.set(false);
    }
  }
}
