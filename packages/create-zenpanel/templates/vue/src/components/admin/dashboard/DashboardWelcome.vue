<script setup lang="ts">
import { computed } from "vue";
import { useAdminAuth } from "@/composables/use-admin-auth";
import { adminConfig } from "@/config/admin.config";
import { CalendarDays, FolderKanban, Settings } from "lucide-vue-next";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatToday() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const auth = useAdminAuth();
const name = computed(() => auth.admin?.username ?? adminConfig.brand.name);
</script>

<template>
  <div
    class="relative overflow-hidden rounded-2xl border border-brand-600 bg-brand-600 p-5 sm:p-6 lg:p-8 dark:border-brand-500/20"
  >

    <div class="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <p class="text-sm font-medium text-brand-100">{{ getGreeting() }}, {{ name }}</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Dashboard overview
        </h1>
        <p class="mt-2 flex items-center gap-2 text-sm text-brand-100/90">
          <CalendarDays class="h-4 w-4 shrink-0" />
          {{ formatToday() }}
        </p>
      </div>

      <div class="flex shrink-0 flex-wrap gap-2">
        <RouterLink
          to="/admin/projects"
          class="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <FolderKanban class="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
          <span class="text-brand-600">Manage projects</span>
        </RouterLink>
        <RouterLink
          to="/admin/settings"
          class="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/40 bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <Settings class="h-4 w-4" />
          Settings
        </RouterLink>
      </div>
    </div>
  </div>
</template>
