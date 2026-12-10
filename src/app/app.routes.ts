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
  placeholder('professeurs', 'Professeurs'),
  placeholder('cours', 'Cours'),
  placeholder('classes', 'Classes'),
  placeholder('affectations', 'Affectations'),
  placeholder('seances', 'Séances'),
  placeholder('pointages', 'Pointages'),
  placeholder('bornes', 'Bornes'),
  placeholder('facturation', 'Facturation'),
  placeholder('parametrage', 'Paramétrage'),
  { path: '**', redirectTo: 'dashboard' },
];
