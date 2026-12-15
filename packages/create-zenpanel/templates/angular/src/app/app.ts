import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ThemeService } from './core/theme.service';
import { AdminToastHostComponent } from './admin/ui/admin-toast-host.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AdminToastHostComponent],
  template: `<router-outlet /><app-admin-toast-host />`,
})
export class App {
  // Injected eagerly so the persisted/system theme is applied to <html>
  // on every route (including "/"), not just routes that happen to use it.
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private previousPath: string | null = null;

  constructor() {
    void this.theme;
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((e) => {
        const path = e.urlAfterRedirects.split(/[?#]/)[0] ?? '/';
        const changed = this.previousPath !== null && this.previousPath !== path;
        this.previousPath = path;
        if (!changed) return;
        // Admin shell pages scroll/focus inside #admin-main (see shell);
        // everything else (home, login, 404) scrolls the window.
        if (path === '/admin' || path.startsWith('/admin/')) {
          if (path !== '/admin/login') return;
        }
        window.scrollTo({ top: 0 });
        requestAnimationFrame(() => {
          const heading = document.querySelector<HTMLElement>('main h1, h1');
          if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus({ preventScroll: true });
          }
        });
      });
  }
}
