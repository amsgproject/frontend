import { Routes } from '@angular/router';
import { authenticatedGuard, loggedInGuard, guestGuard, permissionGuard } from './core/auth/gardes';
import { Dashboard } from './features/dashboard/dashboard';
import { Coque } from './layout/coque/coque';
import { PlaceholderPage } from './features/placeholder-page/placeholder-page';

const APP_NAME = 'Time Tracker';

const placeholder = (path: string, title: string) => ({
  path,
  component: PlaceholderPage,
  data: { title },
  title: `${title} — ${APP_NAME}`,
});

export const routes: Routes = [
  {
    // Page de l'appareil de pointage : publique, la borne s'identifie par son propre cookie.
    path: 'borne',
    loadComponent: () => import('./features/borne/borne-page').then((m) => m.TerminalPage),
    title: `Borne de pointage — ${APP_NAME}`,
  },
  {
    path: 'connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/connexion-page').then((m) => m.LoginPage),
    title: `Connexion — ${APP_NAME}`,
  },
  {
    path: 'mot-de-passe-oublie',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/mot-de-passe-oublie-page').then((m) => m.ForgotPasswordPage),
    title: `Mot de passe oublié — ${APP_NAME}`,
  },
  {
    path: 'reinitialiser-mot-de-passe',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/reinitialiser-mot-de-passe-page').then((m) => m.ResetPasswordPage),
    title: `Nouveau mot de passe — ${APP_NAME}`,
  },
  {
    path: 'changer-mot-de-passe',
    canActivate: [loggedInGuard],
    loadComponent: () =>
      import('./features/auth/changer-mot-de-passe-page').then((m) => m.ChangePasswordPage),
    title: `Changer mon mot de passe — ${APP_NAME}`,
  },
  {
    path: '',
    component: Coque,
    canActivate: [authenticatedGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'mon-profil',
        loadComponent: () => import('./features/profil/profil-page').then((m) => m.ProfilePage),
        title: `Profil — ${APP_NAME}`,
      },

      { path: 'dashboard', component: Dashboard, title: `Tableau de bord — ${APP_NAME}` },
      { ...placeholder('cours', 'Cours'), canActivate: [permissionGuard('read', 'Cours')] },
      { ...placeholder('classes', 'Classes'), canActivate: [permissionGuard('read', 'Classe')] },
      {
        ...placeholder('affectations', 'Affectations'),
        canActivate: [permissionGuard('read', 'Affectation')],
      },
      { ...placeholder('seances', 'Séances'), canActivate: [permissionGuard('read', 'Seance')] },
      {
        ...placeholder('pointages', 'Pointages'),
        canActivate: [permissionGuard('read', 'Pointage')],
      },
      {
        path: 'bornes',
        canActivate: [permissionGuard('read', 'Borne')],
        loadComponent: () => import('./features/bornes/bornes-page').then((m) => m.TerminalsPage),
        title: `Bornes — ${APP_NAME}`,
      },
      {
        path: 'professeurs',
        canActivate: [permissionGuard('read', 'Professeur')],
        data: { role: 'TEACHER' },
        loadComponent: () =>
          import('./features/utilisateurs/utilisateurs-page').then((m) => m.UsersPage),
        title: `Professeurs — ${APP_NAME}`,
      },
      {
        path: 'gestionnaires',
        canActivate: [permissionGuard('read', 'Utilisateur')],
        data: { role: 'MANAGER' },
        loadComponent: () =>
          import('./features/utilisateurs/utilisateurs-page').then((m) => m.UsersPage),
        title: `Gestionnaires — ${APP_NAME}`,
      },
      {
        path: 'professeurs/:id',
        canActivate: [permissionGuard('read', 'Professeur')],
        data: { role: 'TEACHER' },
        loadComponent: () =>
          import('./features/utilisateurs/detail-utilisateur-page').then((m) => m.UserDetailPage),
        title: `Fiche professeur — ${APP_NAME}`,
      },
      {
        path: 'gestionnaires/:id',
        canActivate: [permissionGuard('read', 'Utilisateur')],
        data: { role: 'MANAGER' },
        loadComponent: () =>
          import('./features/utilisateurs/detail-utilisateur-page').then((m) => m.UserDetailPage),
        title: `Fiche gestionnaire — ${APP_NAME}`,
      },
      {
        ...placeholder('facturation', 'Facturation'),
        canActivate: [permissionGuard('read', 'Facture')],
      },
      {
        path: 'parametrage',
        canActivate: [permissionGuard('read', 'Parametre')],
        loadComponent: () =>
          import('./features/parametrage/parametrage-page').then((m) => m.SettingsPage),
        title: `Paramétrage — ${APP_NAME}`,
      },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];
