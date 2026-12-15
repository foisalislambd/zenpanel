<script setup lang="ts">
import type { Component } from "vue";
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
} from "lucide-vue-next";

defineProps<{ stats: DashboardStats }>();

type StatCardProps = {
  label: string;
  value: string | number;
  icon: Component;
  iconBg: string;
  iconClass: string;
};

const cards: (stats: DashboardStats) => StatCardProps[] = (stats) => [
  {
    label: "Revenue",
    value: formatCurrency(stats.totalRevenue),
    icon: DollarSign,
    iconBg: "bg-brand-50 dark:bg-brand-500/15",
    iconClass: "text-brand-600 dark:text-brand-400",
  },
  {
    label: "Users",
    value: stats.totalUsers.toLocaleString(),
    icon: Users,
    iconBg: "bg-blue-50 dark:bg-blue-500/15",
    iconClass: "text-blue-600 dark:text-blue-400",
  },
  {
    label: "Orders (7d)",
    value: stats.newOrdersLast7Days.toLocaleString(),
    icon: ShoppingCart,
    iconBg: "bg-violet-50 dark:bg-violet-500/15",
    iconClass: "text-violet-600 dark:text-violet-400",
  },
  {
    label: "Messages",
    value: stats.unreadMessages.toLocaleString(),
    icon: MessageCircle,
    iconBg: "bg-amber-50 dark:bg-amber-500/15",
    iconClass: "text-amber-600 dark:text-amber-400",
  },
  {
    label: "Projects",
    value: stats.totalProjects.toLocaleString(),
    icon: FolderKanban,
    iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  },
  {
    label: "Subscribers",
    value: stats.newsletterSubscribers.toLocaleString(),
    icon: Mail,
    iconBg: "bg-rose-50 dark:bg-rose-500/15",
    iconClass: "text-rose-600 dark:text-rose-400",
  },
  {
    label: "Blog posts",
    value: stats.publishedPosts.toLocaleString(),
    icon: Newspaper,
    iconBg: "bg-cyan-50 dark:bg-cyan-500/15",
    iconClass: "text-cyan-600 dark:text-cyan-400",
  },
  {
    label: "Admins",
    value: stats.totalAdmins.toLocaleString(),
    icon: ShieldCheck,
    iconBg: "bg-indigo-50 dark:bg-indigo-500/15",
    iconClass: "text-indigo-600 dark:text-indigo-400",
  },
  {
    label: "Services",
    value: stats.totalServices.toLocaleString(),
    icon: Briefcase,
    iconBg: "bg-teal-50 dark:bg-teal-500/15",
    iconClass: "text-teal-600 dark:text-teal-400",
  },
  {
    label: "Products",
    value: stats.totalProducts.toLocaleString(),
    icon: Package,
    iconBg: "bg-orange-50 dark:bg-orange-500/15",
    iconClass: "text-orange-600 dark:text-orange-400",
  },
  {
    label: "Categories",
    value: stats.totalCategories.toLocaleString(),
    icon: FolderTree,
    iconBg: "bg-lime-50 dark:bg-lime-500/15",
    iconClass: "text-lime-600 dark:text-lime-400",
  },
  {
    label: "Service orders",
    value: stats.totalServiceOrders.toLocaleString(),
    icon: Receipt,
    iconBg: "bg-fuchsia-50 dark:bg-fuchsia-500/15",
    iconClass: "text-fuchsia-600 dark:text-fuchsia-400",
  },
];
</script>

<template>
  <div class="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
    <div
      v-for="card in cards($props.stats)"
      :key="card.label"
      class="admin-card h-full min-w-0 overflow-hidden"
    >
      <div class="flex h-full items-center justify-between gap-2 p-3.5">
        <div class="min-w-0">
          <p class="truncate text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {{ card.label }}
          </p>
          <p class="mt-0.5 truncate text-lg font-semibold tracking-tight text-gray-900 dark:text-white sm:text-xl">
            {{ card.value }}
          </p>
        </div>
        <div :class="['hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[420px]:flex', card.iconBg]">
          <component :is="card.icon" :class="['h-[18px] w-[18px]', card.iconClass]" aria-hidden="true" />
        </div>
      </div>
    </div>
  </div>
</template>
