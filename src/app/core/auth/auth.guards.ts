import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Login is not required in the prototype: opening an inner page without a session uses the
 * demo account. Redirect to `/login` here when real authentication exists.
 */
export const demoSessionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.isAuthenticated()) auth.enterDemo();
  return true;
};
