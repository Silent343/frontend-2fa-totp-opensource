import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/infrastructure/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'login/totp',
    loadComponent: () =>
      import('./features/auth/totp-challenge/totp-challenge.component').then((m) => m.TotpChallengeComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'dashboard/setup-2fa',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/totp-setup/totp-setup.component').then((m) => m.TotpSetupComponent),
  },
  { path: '**', redirectTo: 'login' },
];
