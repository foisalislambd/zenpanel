<script lang="ts">
  import type { Snippet } from "svelte";
  import { useAdminAuth } from "@/context/admin-auth-context.svelte";
  import { navigate, usePathname } from "@/lib/router.svelte";
  import AdminLoading from "@/components/admin/ui/AdminLoading.svelte";

  type Props = { children?: Snippet };
  let { children }: Props = $props();

  const auth = useAdminAuth();
  const location = usePathname();

  $effect(() => {
    if (!auth.loading && !auth.admin) {
      const next = `${location.current}${location.search}`;
      const target =
        next && next !== "/admin"
          ? `/admin/login?next=${encodeURIComponent(next)}`
          : "/admin/login";
      navigate(target, { replace: true });
    }
  });
</script>

{#if !auth.loading && auth.admin}
  {@render children?.()}
{:else}
  <AdminLoading message={auth.loading ? "Loading…" : "Redirecting to sign in…"} fullHeight />
{/if}
