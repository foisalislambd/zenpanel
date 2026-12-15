<script setup lang="ts">
import { watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAdminAuth } from "@/composables/use-admin-auth";
import AdminLoading from "@/components/admin/ui/AdminLoading.vue";

const auth = useAdminAuth();
const route = useRoute();
const router = useRouter();

watch(
  () => auth.admin,
  (admin) => {
    if (!auth.loading && !admin) {
      const next = route.fullPath;
      void router.replace({
        path: "/admin/login",
        query: next && next !== "/admin/login" ? { next } : undefined,
      });
    }
  },
  { immediate: true },
);
</script>

<template>
  <template v-if="!auth.loading && auth.admin">
    <slot />
  </template>
  <AdminLoading
    v-else
    :message="auth.loading ? 'Loading…' : 'Redirecting to sign in…'"
    full-height
  />
</template>
