<script lang="ts">
  import type { DashboardStats } from "@/lib/admin-api";
  import { formatCurrency } from "@/lib/format";
  import {
    Briefcase,
    DollarSign,
    FolderKanban,
    FolderTree,
    Mail,
    MessageCircle,
    Newspaper,
    Package,
    Receipt,
    ShieldCheck,
    ShoppingCart,
    Users,
  } from "lucide-svelte";
  import type { LucideIcon } from "@/lib/icon-types";

  type Props = { stats: DashboardStats };
  let { stats }: Props = $props();

  type StatCardProps = {
    label: string;
    value: string | number;
    icon: LucideIcon;
    iconBg: string;
    iconClass: string;
  };
</script>

{#snippet statCard({ label, value, icon: Icon, iconBg, iconClass }: StatCardProps)}
  <div class="admin-card h-full overflow-hidden">
    <div class="flex h-full items-center justify-between gap-2 p-3.5">
      <div class="min-w-0 flex-1">
        <p class="truncate text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
          {label}
        </p>
        <p class="mt-0.5 truncate text-lg font-semibold tracking-tight text-gray-900 dark:text-white sm:text-xl">
          {value}
        </p>
      </div>
      <div class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[420px]:flex {iconBg}">
        <Icon class="h-[18px] w-[18px] {iconClass}" aria-hidden={true} />
      </div>
    </div>
  </div>
{/snippet}

<div class="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
  {@render statCard({
    label: "Revenue",
    value: formatCurrency(stats.totalRevenue),
    icon: DollarSign,
    iconBg: "bg-brand-50 dark:bg-brand-500/15",
    iconClass: "text-brand-600 dark:text-brand-400",
  })}
  {@render statCard({
    label: "Users",
    value: stats.totalUsers.toLocaleString(),
    icon: Users,
    iconBg: "bg-blue-50 dark:bg-blue-500/15",
    iconClass: "text-blue-600 dark:text-blue-400",
  })}
  {@render statCard({
    label: "Orders (7d)",
    value: stats.newOrdersLast7Days.toLocaleString(),
    icon: ShoppingCart,
    iconBg: "bg-violet-50 dark:bg-violet-500/15",
    iconClass: "text-violet-600 dark:text-violet-400",
  })}
  {@render statCard({
    label: "Messages",
    value: stats.unreadMessages.toLocaleString(),
    icon: MessageCircle,
    iconBg: "bg-amber-50 dark:bg-amber-500/15",
    iconClass: "text-amber-600 dark:text-amber-400",
  })}
  {@render statCard({
    label: "Projects",
    value: stats.totalProjects.toLocaleString(),
    icon: FolderKanban,
    iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  })}
  {@render statCard({
    label: "Subscribers",
    value: stats.newsletterSubscribers.toLocaleString(),
    icon: Mail,
    iconBg: "bg-rose-50 dark:bg-rose-500/15",
    iconClass: "text-rose-600 dark:text-rose-400",
  })}
  {@render statCard({
    label: "Blog posts",
    value: stats.publishedPosts.toLocaleString(),
    icon: Newspaper,
    iconBg: "bg-cyan-50 dark:bg-cyan-500/15",
    iconClass: "text-cyan-600 dark:text-cyan-400",
  })}
  {@render statCard({
    label: "Admins",
    value: stats.totalAdmins.toLocaleString(),
    icon: ShieldCheck,
    iconBg: "bg-indigo-50 dark:bg-indigo-500/15",
    iconClass: "text-indigo-600 dark:text-indigo-400",
  })}
  {@render statCard({
    label: "Services",
    value: stats.totalServices.toLocaleString(),
    icon: Briefcase,
    iconBg: "bg-teal-50 dark:bg-teal-500/15",
    iconClass: "text-teal-600 dark:text-teal-400",
  })}
  {@render statCard({
    label: "Products",
    value: stats.totalProducts.toLocaleString(),
    icon: Package,
    iconBg: "bg-orange-50 dark:bg-orange-500/15",
    iconClass: "text-orange-600 dark:text-orange-400",
  })}
  {@render statCard({
    label: "Categories",
    value: stats.totalCategories.toLocaleString(),
    icon: FolderTree,
    iconBg: "bg-lime-50 dark:bg-lime-500/15",
    iconClass: "text-lime-600 dark:text-lime-400",
  })}
  {@render statCard({
    label: "Service orders",
    value: stats.totalServiceOrders.toLocaleString(),
    icon: Receipt,
    iconBg: "bg-fuchsia-50 dark:bg-fuchsia-500/15",
    iconClass: "text-fuchsia-600 dark:text-fuchsia-400",
  })}
</div>
