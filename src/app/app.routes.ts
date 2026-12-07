import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    data: { mode: 'login' },
    loadComponent: () =>
      import('./features/auth/login/login').then((module) => module.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    data: { mode: 'register' },
    loadComponent: () =>
      import('./features/auth/login/login').then((module) => module.Login),
  },
  {
    path: 'recover-account',
    data: { mode: 'legacy-email' },
    loadComponent: () =>
      import('./features/auth/login/login').then((module) => module.Login),
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/verify-email/verify-email').then(
        (module) => module.VerifyEmail,
      ),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'studios',
  },
  {
    path: 'studios',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/studios/studios/studios').then(
        (module) => module.Studios,
      ),
  },
  {
    path: 'games',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/games/games/games').then(
        (module) => module.Games,
      ),
  },
  {
    path: '**',
    redirectTo: 'studios',
  },
];
