<script lang="ts">
  import { tick } from "svelte";
  import { activateDialog } from "@/lib/dialog";
  import { adminConfig, adminNavItems } from "@/config/admin.config";
  import {
    SIDEBAR_WIDTH_COLLAPSED,
    SIDEBAR_WIDTH_EXPANDED,
    useAdminSidebar,
  } from "@/context/admin-sidebar-context.svelte";
  import { isAdminNavActive, isExternalUrl } from "@/lib/admin-nav";
  import { usePathname } from "@/lib/router.svelte";
  import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-svelte";
  import RouterLink from "@/components/RouterLink.svelte";

  const sidebar = useAdminSidebar();
  const pathname = usePathname();

  $effect(() => {
    pathname.current;
    sidebar.closeMobileSidebar();
  });

  const showLabels = $derived(!sidebar.isDesktop || sidebar.isExpanded || sidebar.isMobileOpen);
  const desktopWidth = $derived(sidebar.isExpanded ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_COLLAPSED);
  const mobileClosed = $derived(!sidebar.isDesktop && !sidebar.isMobileOpen);
  const { brand } = adminConfig;
  let asideRef = $state<HTMLElement | null>(null);

  // Mobile drawer is modal: trap focus inside, Escape closes, focus returns to trigger.
  $effect(() => {
    if (sidebar.isDesktop || !sidebar.isMobileOpen || !asideRef) return;
    let cancelled = false;
    let release: (() => void) | null = null;
    const el = asideRef;
    void tick().then(() => {
      if (cancelled || !el.isConnected) return;
      release = activateDialog(
        el,
        () => sidebar.closeMobileSidebar(),
        el.querySelector<HTMLElement>('[aria-label="Close menu"]'),
      );
    });
    return () => {
      cancelled = true;
      release?.();
    };
  });
  const siteUrl = brand.siteUrl || "/";

  const navGroups = adminNavItems.reduce<{ section: string; items: typeof adminNavItems }[]>(
    (groups, item) => {
      const section = item.section || "Menu";
      const last = groups[groups.length - 1];
      if (last?.section === section) last.items.push(item);
      else groups.push({ section, items: [item] });
      return groups;
    },
    [],
  );
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<aside
  bind:this={asideRef}
  tabindex={!sidebar.isDesktop && sidebar.isMobileOpen ? -1 : undefined}
  role={!sidebar.isDesktop && sidebar.isMobileOpen ? "dialog" : undefined}
  aria-modal={!sidebar.isDesktop && sidebar.isMobileOpen ? true : undefined}
  style:width={sidebar.isDesktop ? `${desktopWidth}px` : `${Math.min(320, SIDEBAR_WIDTH_EXPANDED)}px`}
  class="fixed top-0 left-0 z-50 flex h-dvh flex-col border-r border-gray-200 bg-white transition-[width,transform] duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 {sidebar.isMobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0"
  aria-label="Admin navigation"
  aria-hidden={mobileClosed || undefined}
  inert={mobileClosed || undefined}
>
  <div class="admin-topbar flex items-center gap-2 px-3">
    <RouterLink
      href="/admin"
      onclick={() => sidebar.closeMobileSidebar()}
      aria-label={!showLabels ? brand.name : undefined}
      class="flex min-h-10 min-w-0 flex-1 items-center gap-2 {!showLabels ? 'justify-center' : ''}"
    >
      <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
        {brand.letter}
      </span>
      {#if showLabels}
        <div class="min-w-0">
          <p class="truncate text-sm font-semibold text-gray-900 dark:text-white">
            {brand.name}
          </p>
        </div>
      {/if}
    </RouterLink>
    {#if !sidebar.isDesktop}
      <button
        type="button"
        onclick={() => sidebar.closeMobileSidebar()}
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10"
        aria-label="Close menu"
      >
        <X class="h-5 w-5" aria-hidden={true} />
      </button>
    {/if}
  </div>

  <nav class="no-scrollbar flex flex-1 flex-col gap-3 overflow-y-auto px-2.5 py-3">
    {#each navGroups as group, index (group.section)}
      <div class="flex flex-col gap-1">
        {#if showLabels}
          <p class="px-2.5 pb-1 text-[11px] font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
            {group.section}
          </p>
        {:else if index > 0}
          <div class="mx-2 my-1 h-px bg-gray-200 dark:bg-gray-800" aria-hidden="true"></div>
        {/if}
    {#each group.items as item (item.href)}
      {@const active = isAdminNavActive(pathname.current, item.href)}
      {@const Icon = item.icon}
      <RouterLink
        href={item.href}
        onclick={() => sidebar.closeMobileSidebar()}
        title={!showLabels ? item.name : undefined}
        aria-label={!showLabels ? item.name : undefined}
        aria-current={active ? "page" : undefined}
        class="group relative flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 {active ? 'bg-brand-500 text-white' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/8'} {!showLabels ? 'justify-center px-0' : ''}"
      >
        <Icon
          aria-hidden={true}
          class="h-[18px] w-[18px] shrink-0 {active ? 'text-white' : 'text-gray-500 group-hover:text-gray-700 dark:text-gray-400'}"
        />
        {#if showLabels}
          <span class="truncate">{item.name}</span>
        {/if}
      </RouterLink>
    {/each}
      </div>
    {/each}
  </nav>

  <div class="shrink-0 space-y-1 border-t border-gray-200 p-3 dark:border-gray-800">
    {#if isExternalUrl(siteUrl)}
      <a
        href={siteUrl}
        target="_blank"
        rel="noreferrer"
        class="flex min-h-10 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/8 {!showLabels ? 'justify-center' : ''}"
        title={!showLabels ? "View site" : undefined}
        aria-label={!showLabels ? "View site" : undefined}
      >
        <ExternalLink class="h-5 w-5 shrink-0" aria-hidden={true} />
        {#if showLabels}
          <span>View site</span>
        {/if}
      </a>
    {:else}
      <RouterLink
        href={siteUrl}
        onclick={() => sidebar.closeMobileSidebar()}
        class="flex min-h-10 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/8 {!showLabels ? 'justify-center' : ''}"
        title={!showLabels ? "View site" : undefined}
        aria-label={!showLabels ? "View site" : undefined}
      >
        <ExternalLink class="h-5 w-5 shrink-0" aria-hidden={true} />
        {#if showLabels}
          <span>View site</span>
        {/if}
      </RouterLink>
    {/if}

    {#if sidebar.isDesktop}
      <button
        type="button"
        onclick={() => sidebar.toggleSidebar()}
        class="mt-2 flex min-h-10 w-full items-center gap-3 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5 {!showLabels ? 'justify-center' : ''}"
        aria-label={sidebar.isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        aria-expanded={sidebar.isExpanded}
        title={sidebar.isExpanded ? undefined : "Expand sidebar"}
      >
        {#if sidebar.isExpanded}
          <ChevronLeft class="h-5 w-5 shrink-0" aria-hidden={true} />
          <span>Collapse</span>
        {:else}
          <ChevronRight class="h-5 w-5 shrink-0" aria-hidden={true} />
        {/if}
      </button>
    {/if}
  </div>
</aside>
