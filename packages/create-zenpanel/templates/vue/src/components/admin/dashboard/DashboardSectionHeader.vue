<script setup lang="ts">
defineProps<{
  title: string;
  href?: string | null;
  linkLabel?: string;
}>();
</script>

<template>
  <div
    class="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2 sm:px-5 dark:border-gray-800"
  >
    <h2 class="text-[13px] font-semibold text-gray-900 dark:text-white">{{ title }}</h2>
    <slot name="trailing">
      <RouterLink
        v-if="href"
        :to="href"
        class="-my-2 inline-flex min-h-10 items-center px-1 text-xs font-medium text-gray-500 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
      >
        {{ linkLabel ?? "View all" }}
      </RouterLink>
    </slot>
  </div>
</template>
