<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { Menu, Search, Sparkles, X } from "lucide-vue-next";
import { adminConfig } from "@/config/admin.config";
import AdminCommandPalette from "@/components/admin/layout/AdminCommandPalette.vue";
import AdminUserMenu from "@/components/admin/layout/AdminUserMenu.vue";
import AdminThemeToggle from "@/components/admin/ui/AdminThemeToggle.vue";
import { useAdminChatPanel } from "@/composables/use-admin-chat-panel";
import { useAdminSidebar } from "@/composables/use-admin-sidebar";
import { isMacPlatform } from "@/lib/command-palette";
import { cn } from "@/lib/cn";

const sidebar = useAdminSidebar();
const chat = useAdminChatPanel();
const paletteOpen = ref(false);

function onKeyDown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    paletteOpen.value = !paletteOpen.value;
  }
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeyDown));
</script>

<template>
  <header class="admin-topbar sticky top-0 z-30 w-full bg-white dark:bg-gray-900">
    <div class="flex h-full min-w-0 items-center gap-2 px-2 min-[390px]:px-3 sm:gap-4 sm:px-4">
      <button
        type="button"
        :class="[
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5',
          sidebar.isDesktop ? 'lg:hidden' : '',
        ]"
        :aria-label="!sidebar.isDesktop && sidebar.isMobileOpen ? 'Close menu' : 'Open menu'"
        :aria-expanded="!sidebar.isDesktop ? sidebar.isMobileOpen : undefined"
        @click="sidebar.toggleMobileSidebar()"
      >
        <X v-if="!sidebar.isDesktop && sidebar.isMobileOpen" class="h-5 w-5" aria-hidden="true" />
        <Menu v-else class="h-5 w-5" aria-hidden="true" />
      </button>

      <RouterLink to="/admin" class="flex min-w-0 items-center gap-2 lg:hidden" :aria-label="adminConfig.brand.name">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
          {{ adminConfig.brand.letter }}
        </span>
        <span class="hidden truncate text-base font-semibold text-gray-900 sm:inline dark:text-white">{{ adminConfig.brand.name }}</span>
      </RouterLink>

      <div class="hidden flex-1 lg:block lg:max-w-lg">
        <button
          type="button"
          class="flex h-10 w-full items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 pr-2 pl-3 text-sm text-gray-500 transition hover:border-gray-300 hover:bg-white dark:border-gray-800 dark:bg-white/5 dark:text-gray-400 dark:hover:border-gray-700"
          aria-label="Search pages and actions"
          aria-keyshortcuts="Control+K Meta+K"
          @click="paletteOpen = true"
        >
          <Search class="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span class="flex-1 text-left">Search pages and actions…</span>
          <kbd class="rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
            {{ isMacPlatform ? "⌘" : "Ctrl" }} K
          </kbd>
        </button>
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 lg:hidden dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5"
          aria-label="Search pages and actions"
          @click="paletteOpen = true"
        >
          <Search class="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          :class="
            cn(
              'flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg border px-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30',
              chat.isOpen
                ? 'border-brand-300 bg-brand-50 text-brand-700 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5',
            )
          "
          :aria-label="chat.isOpen ? 'Close AI assistant' : 'Open AI assistant'"
          :aria-expanded="chat.isOpen"
          @click="chat.togglePanel()"
        >
          <Sparkles class="h-4 w-4" aria-hidden="true" />
          <span class="hidden sm:inline">AI</span>
        </button>
        <AdminThemeToggle />
        <AdminUserMenu />
      </div>
    </div>
    <AdminCommandPalette v-if="paletteOpen" @close="paletteOpen = false" />
  </header>
</template>
