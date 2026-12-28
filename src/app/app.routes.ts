import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    title: 'Home | Sportfication',
    loadComponent: () => import('./pages/authenticated/home/home').then((m) => m.HomePage),
  },
  {
    path: 'account',
    title: 'Account | Sportfication',
    loadComponent: () => import('./pages/authenticated/account/account').then((m) => m.AccountPage),
  },
  {
    path: 'login',
    title: 'Login | Sportfication',
    loadComponent: () => import('./pages/unauthenticated/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'forgot-password',
    title: 'Forgot password | Sportfication',
    loadComponent: () =>
      import('./pages/unauthenticated/forgot-password/forgot-password').then(
        (m) => m.ForgotPasswordPage,
      ),
  },
  {
    path: 'sign-up',
    title: 'Create account | Sportfication',
    loadComponent: () =>
      import('./pages/unauthenticated/sign-up/sign-up').then((m) => m.SignUpPage),
  },
  { path: '**', redirectTo: 'home' },
];
