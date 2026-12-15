import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard-section-header',
  imports: [RouterLink],
  template: `
    <div
      class="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2 sm:px-5 dark:border-gray-800"
    >
      <h2 class="text-[13px] font-semibold text-gray-900 dark:text-white">{{ title }}</h2>
      <ng-content select="[trailing]" />
      @if (href && !hasTrailing) {
        <a
          [routerLink]="href"
          class="inline-flex min-h-10 items-center text-xs font-medium text-gray-500 transition hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          {{ linkLabel }}
        </a>
      }
    </div>
  `,
})
export class DashboardSectionHeaderComponent {
  @Input({ required: true }) title!: string;
  @Input() href?: string;
  @Input() linkLabel?: string = 'View all';
  @Input() hasTrailing = false;
}
