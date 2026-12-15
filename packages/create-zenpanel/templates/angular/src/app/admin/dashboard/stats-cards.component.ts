import { Component, computed, input } from '@angular/core';
import type { DashboardStats } from '@/app/lib/admin-api';
import { formatCurrency } from '@/app/lib/format';
import { IconComponent } from '@/app/shared/icon.component';

type StatCard = {
  label: string;
  value: string;
  icon: string;
  iconColor: string;
  iconBg: string;
};

@Component({
  selector: 'app-stats-cards',
  host: { class: 'block w-full' },
  imports: [IconComponent],
  template: `
    <div class="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      @for (card of cards(); track card.label) {
        <div class="admin-card h-full overflow-hidden">
          <div class="flex h-full items-center justify-between gap-2 p-3.5">
            <div class="min-w-0">
              <p class="truncate text-[11px] font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">
                {{ card.label }}
              </p>
              <p class="mt-0.5 truncate text-lg font-semibold tracking-tight text-gray-900 dark:text-white sm:text-xl">
                {{ card.value }}
              </p>
            </div>
            <div class="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg min-[420px]:flex" [class]="card.iconBg">
              <app-icon [name]="card.icon" [size]="18" [class]="card.iconColor" />
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class StatsCardsComponent {
  readonly stats = input.required<DashboardStats>();

  readonly cards = computed<StatCard[]>(() => {
    const value = this.stats();
    return [
      {
        label: 'Revenue',
        value: formatCurrency(value.totalRevenue),
        icon: 'dollar-sign',
        iconColor: 'text-brand-600 dark:text-brand-400',
        iconBg: 'bg-brand-50 dark:bg-brand-500/15',
      },
      {
        label: 'Users',
        value: value.totalUsers.toLocaleString(),
        icon: 'users',
        iconColor: 'text-blue-600 dark:text-blue-400',
        iconBg: 'bg-blue-50 dark:bg-blue-500/15',
      },
      {
        label: 'Orders (7d)',
        value: value.newOrdersLast7Days.toLocaleString(),
        icon: 'shopping-cart',
        iconColor: 'text-violet-600 dark:text-violet-400',
        iconBg: 'bg-violet-50 dark:bg-violet-500/15',
      },
      {
        label: 'Messages',
        value: value.unreadMessages.toLocaleString(),
        icon: 'message-circle',
        iconColor: 'text-amber-600 dark:text-amber-400',
        iconBg: 'bg-amber-50 dark:bg-amber-500/15',
      },
      {
        label: 'Projects',
        value: value.totalProjects.toLocaleString(),
        icon: 'folder-kanban',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
        iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
      },
      {
        label: 'Subscribers',
        value: value.newsletterSubscribers.toLocaleString(),
        icon: 'mail',
        iconColor: 'text-rose-600 dark:text-rose-400',
        iconBg: 'bg-rose-50 dark:bg-rose-500/15',
      },
      {
        label: 'Blog posts',
        value: value.publishedPosts.toLocaleString(),
        icon: 'newspaper',
        iconColor: 'text-cyan-600 dark:text-cyan-400',
        iconBg: 'bg-cyan-50 dark:bg-cyan-500/15',
      },
      {
        label: 'Admins',
        value: value.totalAdmins.toLocaleString(),
        icon: 'shield-check',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
      },
      {
        label: 'Services',
        value: value.totalServices.toLocaleString(),
        icon: 'briefcase',
        iconColor: 'text-teal-600 dark:text-teal-400',
        iconBg: 'bg-teal-50 dark:bg-teal-500/15',
      },
      {
        label: 'Products',
        value: value.totalProducts.toLocaleString(),
        icon: 'package',
        iconColor: 'text-orange-600 dark:text-orange-400',
        iconBg: 'bg-orange-50 dark:bg-orange-500/15',
      },
      {
        label: 'Categories',
        value: value.totalCategories.toLocaleString(),
        icon: 'folder-tree',
        iconColor: 'text-lime-600 dark:text-lime-400',
        iconBg: 'bg-lime-50 dark:bg-lime-500/15',
      },
      {
        label: 'Service orders',
        value: value.totalServiceOrders.toLocaleString(),
        icon: 'receipt',
        iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
        iconBg: 'bg-fuchsia-50 dark:bg-fuchsia-500/15',
      },
    ];
  });
}
