import { Routes } from '@angular/router';
import { gardeAuthentifie, gardeConnecte, gardeInvite, gardePermission } from './core/auth/gardes';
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
    loadComponent: () => import('./features/borne/borne-page').then((m) => m.BornePage),
    title: `Borne de pointage — ${APP_NAME}`,
  },
  {
    path: 'connexion',
    canActivate: [gardeInvite],
    loadComponent: () => import('./features/auth/connexion-page').then((m) => m.ConnexionPage),
    title: `Connexion — ${APP_NAME}`,
  },
  {
    path: 'mot-de-passe-oublie',
    canActivate: [gardeInvite],
    loadComponent: () =>
      import('./features/auth/mot-de-passe-oublie-page').then((m) => m.MotDePasseOubliePage),
    title: `Mot de passe oublié — ${APP_NAME}`,
  },
  {
    path: 'reinitialiser-mot-de-passe',
    canActivate: [gardeInvite],
    loadComponent: () =>
      import('./features/auth/reinitialiser-mot-de-passe-page').then(
        (m) => m.ReinitialiserMotDePassePage,
      ),
    title: `Nouveau mot de passe — ${APP_NAME}`,
  },
  {
    path: 'changer-mot-de-passe',
    canActivate: [gardeConnecte],
    loadComponent: () =>
      import('./features/auth/changer-mot-de-passe-page').then((m) => m.ChangerMotDePassePage),
    title: `Changer mon mot de passe — ${APP_NAME}`,
  },
  {
    path: '',
    component: Coque,
    canActivate: [gardeAuthentifie],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'mon-profil',
        loadComponent: () => import('./features/profil/profil-page').then((m) => m.ProfilPage),
        title: `Profil — ${APP_NAME}`,
      },

      { path: 'dashboard', component: Dashboard, title: `Tableau de bord — ${APP_NAME}` },
      { ...placeholder('cours', 'Cours'), canActivate: [gardePermission('read', 'Cours')] },
      { ...placeholder('classes', 'Classes'), canActivate: [gardePermission('read', 'Classe')] },
      {
        ...placeholder('affectations', 'Affectations'),
        canActivate: [gardePermission('read', 'Affectation')],
      },
      { ...placeholder('seances', 'Séances'), canActivate: [gardePermission('read', 'Seance')] },
      {
        ...placeholder('pointages', 'Pointages'),
        canActivate: [gardePermission('read', 'Pointage')],
      },
      {
        path: 'bornes',
        canActivate: [gardePermission('read', 'Borne')],
        loadComponent: () => import('./features/bornes/bornes-page').then((m) => m.BornesPage),
        title: `Bornes — ${APP_NAME}`,
      },
      {
        path: 'professeurs',
        canActivate: [gardePermission('read', 'Professeur')],
        data: { role: 'PROFESSEUR' },
        loadComponent: () =>
          import('./features/utilisateurs/utilisateurs-page').then((m) => m.UtilisateursPage),
        title: `Professeurs — ${APP_NAME}`,
      },
      {
        path: 'gestionnaires',
        canActivate: [gardePermission('read', 'Utilisateur')],
        data: { role: 'GESTIONNAIRE' },
        loadComponent: () =>
          import('./features/utilisateurs/utilisateurs-page').then((m) => m.UtilisateursPage),
        title: `Gestionnaires — ${APP_NAME}`,
      },
      {
        path: 'professeurs/:id',
        canActivate: [gardePermission('read', 'Professeur')],
        data: { role: 'PROFESSEUR' },
        loadComponent: () =>
          import('./features/utilisateurs/detail-utilisateur-page').then(
            (m) => m.DetailUtilisateurPage,
          ),
        title: `Fiche professeur — ${APP_NAME}`,
      },
      {
        path: 'gestionnaires/:id',
        canActivate: [gardePermission('read', 'Utilisateur')],
        data: { role: 'GESTIONNAIRE' },
        loadComponent: () =>
          import('./features/utilisateurs/detail-utilisateur-page').then(
            (m) => m.DetailUtilisateurPage,
          ),
        title: `Fiche gestionnaire — ${APP_NAME}`,
      },
      {
        ...placeholder('facturation', 'Facturation'),
        canActivate: [gardePermission('read', 'Facture')],
      },
      {
        ...placeholder('parametrage', 'Paramétrage'),
        canActivate: [gardePermission('read', 'Parametre')],
      },
      { path: '**', redirectTo: 'dashboard' },
    ],
  },
];
