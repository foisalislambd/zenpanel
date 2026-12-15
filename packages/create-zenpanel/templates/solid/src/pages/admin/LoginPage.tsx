import { AdminLoginForm } from "@/components/admin/auth/admin-login-form";
import { AdminThemeToggle } from "@/components/admin/ui/admin-theme-toggle";
import { adminConfig } from "@/config/admin.config";
import { For } from "solid-js";

function BrandPanel(props: { class?: string }) {
  const { brand } = adminConfig;

  return (
    <div
      class={`flex flex-col items-center justify-center overflow-hidden bg-brand-700 px-8 py-12 text-center sm:px-10 ${props.class ?? ""}`}
    >
      <div class="w-full max-w-md">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/30 bg-white/10 text-xl font-bold text-white sm:h-16 sm:w-16 sm:text-2xl">
          {brand.letter}
        </div>
        <h2 class="mt-6 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          {brand.name}
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-brand-100/90 sm:text-base">
          {brand.loginDescription}
        </p>
        <ul class="mx-auto mt-8 w-fit space-y-3 text-left text-sm text-brand-100/85">
          <For each={brand.loginFeatures}>
            {(item) => (
              <li class="flex items-center gap-3">
                <span
                  class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500/30 text-xs text-brand-200"
                  aria-hidden="true"
                >
                  ✓
                </span>
                {item}
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main class="relative grid min-h-dvh w-full lg:grid-cols-2">
      <div class="absolute top-4 right-4 z-10 sm:top-6 sm:right-6 lg:right-auto lg:left-[calc(50%-3.5rem)]">
        <AdminThemeToggle class="bg-white dark:bg-gray-900" />
      </div>
      <AdminLoginForm />
      <BrandPanel class="hidden min-h-dvh lg:flex" />
    </main>
  );
}
