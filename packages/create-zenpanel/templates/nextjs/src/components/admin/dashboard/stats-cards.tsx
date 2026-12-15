"use client";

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
} from "lucide-react";

type Props = {
  stats: DashboardStats;
};

function StatCard({
  label,
  value,
  icon,
  iconBg,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconBg: string;
}) {
  return (
    <div className="admin-card h-full overflow-hidden">
      <div className="flex h-full items-center justify-between gap-2 p-3.5">
        <div className="min-w-0">
          <p
            className="truncate text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400"
            title={label}
          >
            {label}
          </p>
          <p className="mt-0.5 truncate text-lg font-semibold tracking-tight text-gray-900 dark:text-white sm:text-xl">
            {value}
          </p>
        </div>
        <div
          className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[420px]:flex ${iconBg}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export function StatsCards({ stats }: Props) {
  return (
    <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      <StatCard
        label="Revenue"
        value={formatCurrency(stats.totalRevenue)}
        icon={<DollarSign className="h-[18px] w-[18px] text-brand-600 dark:text-brand-400" />}
        iconBg="bg-brand-50 dark:bg-brand-500/15"
      />
      <StatCard
        label="Users"
        value={stats.totalUsers.toLocaleString()}
        icon={<Users className="h-[18px] w-[18px] text-blue-600 dark:text-blue-400" />}
        iconBg="bg-blue-50 dark:bg-blue-500/15"
      />
      <StatCard
        label="Orders (7d)"
        value={stats.newOrdersLast7Days.toLocaleString()}
        icon={<ShoppingCart className="h-[18px] w-[18px] text-violet-600 dark:text-violet-400" />}
        iconBg="bg-violet-50 dark:bg-violet-500/15"
      />
      <StatCard
        label="Messages"
        value={stats.unreadMessages.toLocaleString()}
        icon={<MessageCircle className="h-[18px] w-[18px] text-amber-600 dark:text-amber-400" />}
        iconBg="bg-amber-50 dark:bg-amber-500/15"
      />
      <StatCard
        label="Projects"
        value={stats.totalProjects.toLocaleString()}
        icon={<FolderKanban className="h-[18px] w-[18px] text-emerald-600 dark:text-emerald-400" />}
        iconBg="bg-emerald-50 dark:bg-emerald-500/15"
      />
      <StatCard
        label="Subscribers"
        value={stats.newsletterSubscribers.toLocaleString()}
        icon={<Mail className="h-[18px] w-[18px] text-rose-600 dark:text-rose-400" />}
        iconBg="bg-rose-50 dark:bg-rose-500/15"
      />
      <StatCard
        label="Blog posts"
        value={stats.publishedPosts.toLocaleString()}
        icon={<Newspaper className="h-[18px] w-[18px] text-cyan-600 dark:text-cyan-400" />}
        iconBg="bg-cyan-50 dark:bg-cyan-500/15"
      />
      <StatCard
        label="Admins"
        value={stats.totalAdmins.toLocaleString()}
        icon={<ShieldCheck className="h-[18px] w-[18px] text-indigo-600 dark:text-indigo-400" />}
        iconBg="bg-indigo-50 dark:bg-indigo-500/15"
      />
      <StatCard
        label="Services"
        value={stats.totalServices.toLocaleString()}
        icon={<Briefcase className="h-[18px] w-[18px] text-teal-600 dark:text-teal-400" />}
        iconBg="bg-teal-50 dark:bg-teal-500/15"
      />
      <StatCard
        label="Products"
        value={stats.totalProducts.toLocaleString()}
        icon={<Package className="h-[18px] w-[18px] text-orange-600 dark:text-orange-400" />}
        iconBg="bg-orange-50 dark:bg-orange-500/15"
      />
      <StatCard
        label="Categories"
        value={stats.totalCategories.toLocaleString()}
        icon={<FolderTree className="h-[18px] w-[18px] text-lime-600 dark:text-lime-400" />}
        iconBg="bg-lime-50 dark:bg-lime-500/15"
      />
      <StatCard
        label="Service orders"
        value={stats.totalServiceOrders.toLocaleString()}
        icon={<Receipt className="h-[18px] w-[18px] text-fuchsia-600 dark:text-fuchsia-400" />}
        iconBg="bg-fuchsia-50 dark:bg-fuchsia-500/15"
      />
    </div>
  );
}
