import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {AuthService} from './auth.service';

export const roleGuard = (requiredRole: 'HR' | 'STAFF'): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }
    if (authService.hasRole(requiredRole)) {
      return true; // Boleh masuk
    }
    return router.createUrlTree(['/dashboard']);
  };
};
