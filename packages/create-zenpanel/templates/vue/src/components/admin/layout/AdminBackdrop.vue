<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import { useAdminSidebar } from "@/composables/use-admin-sidebar";
import { pushEscapeLayer } from "@/lib/dialog";

const sidebar = useAdminSidebar();
let release: (() => void) | null = null;

onMounted(() => {
  release = pushEscapeLayer(() => sidebar.closeMobileSidebar());
});
onBeforeUnmount(() => release?.());
</script>

<template>
  <div
    v-if="sidebar.isMobileOpen && !sidebar.isDesktop"
    class="fixed inset-0 z-40 bg-gray-900/60 lg:hidden"
    aria-hidden="true"
    tabindex="-1"
    @click="sidebar.closeMobileSidebar()"
  />
</template>
