<script setup lang="ts">
import { watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { safeInternalPath } from "@/lib/admin-nav";
import { useAdminAuth } from "@/composables/use-admin-auth";
import AdminLoading from "@/components/admin/ui/AdminLoading.vue";

const auth = useAdminAuth();
const route = useRoute();
const router = useRouter();

watch(
  () => auth.admin,
  (admin) => {
    if (!auth.loading && admin) {
      void router.replace(safeInternalPath(route.query.next));
    }
  },
  { immediate: true },
);
</script>

<template>
  <template v-if="!auth.loading && !auth.admin">
    <slot />
  </template>
  <AdminLoading
    v-else
    :message="auth.loading ? 'Loading…' : 'Redirecting to dashboard…'"
    full-height
  />
</template>
