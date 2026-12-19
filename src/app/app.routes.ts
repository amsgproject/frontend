import { Routes } from '@angular/router';
import { inject } from '@angular/core';
import { homeRoute } from './core/auth/accueil';
import {
  authenticatedGuard,
  loggedInGuard,
  guestGuard,
  permissionGuard,
  teacherAreaGuard,
} from './core/auth/gardes';
import { AuthenticationService } from './core/auth/service-authentification';
import { Dashboard } from './features/dashboard/dashboard';
import { Coque } from './layout/coque/coque';
import { TeacherShell } from './layout/espace-prof/teacher-shell';
import { PlaceholderPage } from './features/placeholder-page/placeholder-page';

const APP_NAME = 'Time Tracker';

/** Page d'accueil selon le rôle : le professeur arrive sur le scan. */
const home = () => {
  const user = inject(AuthenticationService).user();
  return user ? homeRoute(user) : '/connexion';
};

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
    path: 'prof',
    component: TeacherShell,
    canActivate: [authenticatedGuard, teacherAreaGuard],
    children: [
      { path: '', redirectTo: 'scanner', pathMatch: 'full' },
      {
        path: 'scanner',
        loadComponent: () => import('./features/prof/scan-page').then((m) => m.ScanPage),
        title: `Scanner la borne — ${APP_NAME}`,
      },
      {
        path: 'pointages',
        loadComponent: () =>
          import('./features/prof/coming-soon-page').then((m) => m.ComingSoonPage),
        data: {
          title: 'Mes pointages',
          icon: 'clock',
          description:
            'La liste de vos séances pointées apparaîtra ici dès que le pointage sera activé.',
        },
        title: `Mes pointages — ${APP_NAME}`,
      },
      {
        path: 'facturation',
        loadComponent: () =>
          import('./features/prof/coming-soon-page').then((m) => m.ComingSoonPage),
        data: {
          title: 'Ma facturation',
          icon: 'receipt',
          description: 'Vos montants à facturer apparaîtront ici dès que le pointage sera activé.',
        },
        title: `Ma facturation — ${APP_NAME}`,
      },
      {
        path: 'profil',
        loadComponent: () => import('./features/profil/profil-page').then((m) => m.ProfilePage),
        title: `Profil — ${APP_NAME}`,
      },
    ],
  },
  {
    path: '',
    component: Coque,
    canActivate: [authenticatedGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: home },
      {
        path: 'mon-profil',
        loadComponent: () => import('./features/profil/profil-page').then((m) => m.ProfilePage),
        title: `Profil — ${APP_NAME}`,
      },

      { path: 'dashboard', component: Dashboard, title: `Tableau de bord — ${APP_NAME}` },
      { path: 'cours', redirectTo: 'classes', pathMatch: 'full' },
      {
        path: 'classes',
        canActivate: [permissionGuard('read', 'SchoolClass')],
        loadComponent: () =>
          import('./features/planning/class-setup-page').then((m) => m.ClassSetupPage),
        title: 'Classes et cours — Time Tracker',
      },
      {
        path: 'affectations',
        canActivate: [permissionGuard('read', 'Assignment')],
        loadComponent: () =>
          import('./features/affectations/affectations-page').then(
            (m) => m.AffectationsPage,
          ),
        title: `Emploi du temps — ${APP_NAME}`,
      },
      {
        path: 'seances',
        canActivate: [
          permissionGuard('read', 'SchoolClass'),
          permissionGuard('read', 'TeachingSession'),
        ],
        loadComponent: () =>
          import('./features/planning/planning-page').then((m) => m.PlanningPage),
        title: 'Emploi du temps — Time Tracker',
      },
      {
        path: 'pointages',
        canActivate: [permissionGuard('read', 'Clocking')],
        loadComponent: () =>
          import('./features/pointages/pointages-page').then((m) => m.PointagesPage),
        title: `Pointages — ${APP_NAME}`,
      },
      {
        path: 'bornes',
        canActivate: [permissionGuard('read', 'Terminal')],
        loadComponent: () => import('./features/bornes/bornes-page').then((m) => m.TerminalsPage),
        title: `Bornes — ${APP_NAME}`,
      },
      {
        path: 'professeurs',
        canActivate: [permissionGuard('read', 'Teacher')],
        data: { role: 'TEACHER' },
        loadComponent: () =>
          import('./features/utilisateurs/utilisateurs-page').then((m) => m.UsersPage),
        title: `Professeurs — ${APP_NAME}`,
      },
      {
        path: 'gestionnaires',
        canActivate: [permissionGuard('read', 'User')],
        data: { role: 'MANAGER' },
        loadComponent: () =>
          import('./features/utilisateurs/utilisateurs-page').then((m) => m.UsersPage),
        title: `Gestionnaires — ${APP_NAME}`,
      },
      {
        path: 'professeurs/:id',
        canActivate: [permissionGuard('read', 'Teacher')],
        data: { role: 'TEACHER' },
        loadComponent: () =>
          import('./features/utilisateurs/detail-utilisateur-page').then((m) => m.UserDetailPage),
        title: `Fiche professeur — ${APP_NAME}`,
      },
      {
        path: 'gestionnaires/:id',
        canActivate: [permissionGuard('read', 'User')],
        data: { role: 'MANAGER' },
        loadComponent: () =>
          import('./features/utilisateurs/detail-utilisateur-page').then((m) => m.UserDetailPage),
        title: `Fiche gestionnaire — ${APP_NAME}`,
      },
      {
        path: 'facturation',
        canActivate: [permissionGuard('read', 'Invoice')],
        loadComponent: () =>
          import('./features/facturation/facturation-page').then(
            (m) => m.FacturationPage,
          ),
        title: `Facturation — ${APP_NAME}`,
      },
      {
        path: 'parametrage',
        canActivate: [permissionGuard('read', 'Setting')],
        loadComponent: () =>
          import('./features/parametrage/parametrage-page').then((m) => m.SettingsPage),
        title: `Paramétrage — ${APP_NAME}`,
      },
      {
        path: 'annees-scolaires',
        canActivate: [permissionGuard('read', 'AcademicYear')],
        loadComponent: () =>
          import('./features/annees-scolaires/annees-scolaires-page').then(
            (m) => m.AnneesScolairesPage,
          ),
        title: `Années scolaires — ${APP_NAME}`,
      },
      {
        path: 'salles',
        canActivate: [permissionGuard('read', 'Room')],
        loadComponent: () =>
          import('./features/salles/salles-page').then((m) => m.SallesPage),
        title: `Salles — ${APP_NAME}`,
      },
      { path: '**', redirectTo: home },
    ],
  },
];
