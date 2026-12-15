import { Component, computed, inject } from '@angular/core';
import { SidebarService } from '@/app/core/sidebar.service';

@Component({
  selector: 'app-admin-backdrop',
  template: `
    @if (visible()) {
      <div
        class="fixed inset-0 z-40 bg-gray-900/60 lg:hidden"
        aria-hidden="true"
        (click)="sidebar.closeMobileSidebar()"
      ></div>
    }
  `,
})
export class AdminBackdropComponent {
  readonly sidebar = inject(SidebarService);
  readonly visible = computed(() => this.sidebar.isMobileOpen() && !this.sidebar.isDesktop());
}
