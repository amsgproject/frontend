import { Routes } from '@angular/router';
import { Dashboard } from './features/dashboard/dashboard';
import { PlaceholderPage } from './features/placeholder-page/placeholder-page';

const APP_NAME = 'Time Tracker';

const placeholder = (path: string, title: string) => ({
  path,
  component: PlaceholderPage,
  data: { title },
  title: `${title} — ${APP_NAME}`,
});

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: Dashboard, title: `Tableau de bord — ${APP_NAME}` },
  placeholder('cours', 'Cours'),
  placeholder('classes', 'Classes'),
  placeholder('affectations', 'Affectations'),
  placeholder('seances', 'Séances'),
  placeholder('pointages', 'Pointages'),
  {
    path: 'bornes',
    loadComponent: () => import('./features/bornes/bornes-page').then((m) => m.BornesPage),
    title: `Bornes — ${APP_NAME}`,
  },
  {
    path: 'professeurs',
    data: { role: 'PROFESSEUR' },
    loadComponent: () =>
      import('./features/utilisateurs/utilisateurs-page').then((m) => m.UtilisateursPage),
    title: `Professeurs — ${APP_NAME}`,
  },
  {
    path: 'gestionnaires',
    data: { role: 'GESTIONNAIRE' },
    loadComponent: () =>
      import('./features/utilisateurs/utilisateurs-page').then((m) => m.UtilisateursPage),
    title: `Gestionnaires — ${APP_NAME}`,
  },
  {
    path: 'professeurs/:id',
    data: { role: 'PROFESSEUR' },
    loadComponent: () =>
      import('./features/utilisateurs/detail-utilisateur-page').then(
        (m) => m.DetailUtilisateurPage,
      ),
    title: `Fiche professeur — ${APP_NAME}`,
  },
  {
    path: 'gestionnaires/:id',
    data: { role: 'GESTIONNAIRE' },
    loadComponent: () =>
      import('./features/utilisateurs/detail-utilisateur-page').then(
        (m) => m.DetailUtilisateurPage,
      ),
    title: `Fiche gestionnaire — ${APP_NAME}`,
  },
  placeholder('facturation', 'Facturation'),
  placeholder('parametrage', 'Paramétrage'),
  { path: '**', redirectTo: 'dashboard' },
];
