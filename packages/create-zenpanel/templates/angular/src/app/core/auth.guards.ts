import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, safeAdminNextUrl } from './auth.service';

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.admin()) return true;
  const next = safeAdminNextUrl(state.url);
  return router.createUrlTree(['/admin/login'], {
    queryParams: next && next !== '/admin' ? { next } : {},
  });
};

export const guestGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.admin()) return true;
  return router.parseUrl(safeAdminNextUrl(route.queryParamMap.get('next')) ?? '/admin');
};
