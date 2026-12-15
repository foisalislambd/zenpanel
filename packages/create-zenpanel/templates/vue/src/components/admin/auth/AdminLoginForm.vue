<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ArrowLeft, Eye, EyeOff, Lock, User } from "lucide-vue-next";
import { useAdminAuth } from "@/composables/use-admin-auth";
import { adminConfig } from "@/config/admin.config";
import { firstError, validateLogin, type FieldErrors } from "@/lib/admin-forms";
import { isExternalUrl, safeInternalPath } from "@/lib/admin-nav";

const inputClass =
  "h-11 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-4 text-base sm:text-sm text-gray-900 transition placeholder:text-gray-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const errorInputClass = "border-error-500 focus:border-error-500 focus:ring-error-500/20 dark:border-error-500";

const backLinkClass =
  "inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200";

const auth = useAdminAuth();
const router = useRouter();
const route = useRoute();

const username = ref("");
const password = ref("");
const showPassword = ref(false);
const submitting = ref(false);
const error = ref<string | null>(null);
const fieldErrors = ref<FieldErrors<"username" | "password">>({});

const siteUrl = adminConfig.brand.siteUrl || "/";

async function handleSubmit() {
  if (submitting.value) return;
  error.value = null;
  const next = validateLogin(username.value, password.value);
  fieldErrors.value = next;
  const first = firstError(["username", "password"] as const, next);
  if (first) {
    document.getElementById(`admin-${first}`)?.focus();
    return;
  }
  submitting.value = true;

  try {
    // Preview only: any non-empty username/password signs in (see note below).
    // Wire this to your real auth API before production.
    await auth.login(username.value.trim());
    await router.replace(safeInternalPath(route.query.next));
  } catch {
    error.value = "Invalid username or password.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-16">
    <div class="mx-auto w-full max-w-[400px]">
      <a v-if="isExternalUrl(siteUrl)" :href="siteUrl" :class="backLinkClass">
        <ArrowLeft class="h-4 w-4" aria-hidden="true" />
        Back to site
      </a>
      <RouterLink v-else :to="siteUrl" :class="backLinkClass">
        <ArrowLeft class="h-4 w-4" aria-hidden="true" />
        Back to site
      </RouterLink>

      <div class="mt-8 lg:mt-10">
        <div
          class="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-base font-bold text-white lg:hidden"
        >
          {{ adminConfig.brand.letter }}
        </div>
        <h1
          class="text-2xl font-semibold tracking-tight text-gray-900 dark:text-white sm:text-[1.75rem]"
        >
          Sign in
        </h1>
      </div>

      <form class="mt-8 space-y-5" novalidate @submit.prevent="handleSubmit">
        <div>
          <label
            for="admin-username"
            class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Username
          </label>
          <div class="relative">
            <User
              aria-hidden="true"
              class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500"
            />
            <input
              id="admin-username"
              v-model="username"
              type="text"
              autocomplete="username"
              placeholder="Enter username"
              :aria-invalid="Boolean(fieldErrors.username)"
              :aria-describedby="fieldErrors.username ? 'admin-username-error' : undefined"
              :class="[inputClass, fieldErrors.username ? errorInputClass : '']"
              @input="delete fieldErrors.username"
            />
          </div>
          <p v-if="fieldErrors.username" id="admin-username-error" class="mt-1.5 text-sm text-error-500">
            {{ fieldErrors.username }}
          </p>
        </div>

        <div>
          <label
            for="admin-password"
            class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Password
          </label>
          <div class="relative">
            <Lock
              aria-hidden="true"
              class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500"
            />
            <input
              id="admin-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="Enter password"
              :aria-invalid="Boolean(fieldErrors.password)"
              :aria-describedby="fieldErrors.password ? 'admin-password-error' : undefined"
              :class="[inputClass, 'pr-11', fieldErrors.password ? errorInputClass : '']"
              @input="delete fieldErrors.password"
            />
            <button
              type="button"
              class="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-gray-300"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="h-4 w-4" aria-hidden="true" />
              <Eye v-else class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p v-if="fieldErrors.password" id="admin-password-error" class="mt-1.5 text-sm text-error-500">
            {{ fieldErrors.password }}
          </p>
        </div>

        <p
          v-if="error"
          class="rounded-lg border border-error-500/30 bg-error-50 px-3 py-2.5 text-sm text-error-500 dark:bg-error-500/10"
          role="alert"
        >{{ error }}</p>

        <button
          type="submit"
          :disabled="submitting"
          class="flex h-11 w-full items-center justify-center rounded-lg bg-brand-500 text-sm font-semibold text-white transition hover:bg-brand-600 focus:ring-2 focus:ring-brand-500/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ submitting ? "Signing in…" : "Sign in to dashboard" }}
        </button>
      </form>

      <p
        class="mt-8 rounded-lg border border-dashed border-gray-300 px-3 py-2.5 text-center text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400"
      >
        Preview only — any username and password will sign you in. No real
        authentication; connect your API before production.
      </p>
    </div>
  </div>
</template>
