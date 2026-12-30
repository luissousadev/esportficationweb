import { inject } from '@angular/core';
import { RedirectFunction, Routes } from '@angular/router';
import { sessionGuard } from './core/auth/auth.guards';
import { AuthService } from './core/auth/auth.service';
import { ProfileService } from './core/profile/profile.service';
import { onboardingStepGuard, profileGuard } from './core/profile/profile.guards';

/** Whoever is signed in goes straight to the app when it opens. */
const start: RedirectFunction = () =>
  inject(AuthService).isAuthenticated() ? inject(ProfileService).startUrl() : '/login';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: start },
  { path: 'account', redirectTo: 'profile' },
  {
    path: 'login',
    title: 'Entrar | Sportfication',
    loadComponent: () => import('./pages/unauthenticated/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'forgot-password',
    title: 'Esqueci a senha | Sportfication',
    loadComponent: () =>
      import('./pages/unauthenticated/forgot-password/forgot-password').then(
        (m) => m.ForgotPasswordPage,
      ),
  },
  {
    path: 'sign-up',
    title: 'Criar conta | Sportfication',
    loadComponent: () =>
      import('./pages/unauthenticated/sign-up/sign-up').then((m) => m.SignUpPage),
  },
  { path: 'onboarding', pathMatch: 'full', redirectTo: 'onboarding/1' },
  {
    path: 'onboarding/:step',
    title: 'Seu ponto de partida | Sportfication',
    canActivate: [sessionGuard, onboardingStepGuard],
    loadComponent: () =>
      import('./pages/authenticated/onboarding/onboarding').then((m) => m.OnboardingPage),
  },
  {
    path: '',
    canActivate: [sessionGuard],
    loadComponent: () =>
      import('./layout/authenticated-layout/authenticated-layout').then(
        (m) => m.AuthenticatedLayout,
      ),
    children: [
      {
        path: 'home',
        title: 'Início | Sportfication',
        loadComponent: () => import('./pages/authenticated/home/home').then((m) => m.HomePage),
      },
      {
        path: 'run',
        title: 'Corrida com GPS | Sportfication',
        loadComponent: () => import('./pages/authenticated/run/run').then((m) => m.RunPage),
      },
      {
        path: 'history',
        title: 'Histórico | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/history/history').then((m) => m.HistoryPage),
      },
      {
        path: 'history/:id',
        title: 'Detalhes da corrida | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/run-detail/run-detail').then((m) => m.RunDetailPage),
      },
      {
        path: 'evolution',
        title: 'Evolução | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/evolution/evolution').then((m) => m.EvolutionPage),
      },
      {
        path: 'profile',
        title: 'Perfil | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/profile/profile').then((m) => m.ProfilePage),
      },
      {
        path: 'complete-profile',
        title: 'Completar perfil | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/game-profile/game-profile').then((m) => m.GameProfilePage),
      },
      {
        path: 'goals',
        title: 'Metas e treinos | Sportfication',
        loadComponent: () => import('./pages/authenticated/goals/goals').then((m) => m.GoalsPage),
      },
      {
        path: 'workouts',
        title: 'Meus treinos | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/workouts/workouts').then((m) => m.WorkoutsPage),
      },
      {
        path: 'workouts/new',
        title: 'Criar treino | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/workout-form/workout-form').then((m) => m.WorkoutFormPage),
      },
      {
        path: 'workouts/:id',
        title: 'Editar treino | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/workout-form/workout-form').then((m) => m.WorkoutFormPage),
      },
      {
        path: 'workouts/:id/pace',
        title: 'Ritmo do treino | Sportfication',
        loadComponent: () =>
          import('./pages/authenticated/workout-pace/workout-pace').then((m) => m.WorkoutPacePage),
      },
      {
        path: 'goal',
        title: 'Minhas metas | Sportfication',
        canActivate: [profileGuard],
        loadComponent: () => import('./pages/authenticated/goal/goal').then((m) => m.GoalPage),
      },
    ],
  },
  { path: '**', redirectTo: start },
];
