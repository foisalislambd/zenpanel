<script lang="ts">
  import { useAdminSidebar } from "@/context/admin-sidebar-context.svelte";

  const sidebar = useAdminSidebar();
</script>

{#if sidebar.isMobileOpen && !sidebar.isDesktop}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="fixed inset-0 z-40 bg-gray-900/60 lg:hidden"
    onclick={() => sidebar.closeMobileSidebar()}
    aria-hidden="true"
  ></div>
{/if}
