/**
 * Example: mount ZenPanel admin routes inside an existing Angular app.
 *
 * The full route table lives in `src/app/app.routes.ts`. To embed only the
 * admin section in your own router, spread `adminRoutes` under your chosen
 * parent path and keep the shell + guards so login/redirects still work:
 *
 * ```ts
 * import { adminRoutes, adminShellRoute } from './zenpanel-admin-routes.example';
 *
 * export const routes: Routes = [
 *   { path: '', component: YourHomeComponent },
 *   adminShellRoute, // mounts at /admin with guards + shell
 *   // ...or mount the children yourself:
 *   // { path: 'admin', canActivate: [adminGuard], component: AdminShellComponent, children: adminRoutes },
 * ];
 * ```
 */
import type { Route } from '@angular/router';
import { routes } from './app/app.routes';

/** The `/admin` shell route (guard + layout + children) from app.routes. */
export const adminShellRoute: Route | undefined = routes.find((route) => route.path === 'admin');

/** Admin child routes (dashboard, users, settings, ...) for custom mounting. */
export const adminRoutes: Route[] = adminShellRoute?.children ?? [];

/** Child route paths, e.g. ['', 'projects', 'users', 'settings']. */
export const adminRoutePaths: string[] = adminRoutes.map((route) => route.path ?? '');
