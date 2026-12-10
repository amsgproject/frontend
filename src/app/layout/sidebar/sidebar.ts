import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavSection } from '../../core/models/time-tracker.model';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, UiIcon],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly navigate = output<void>();

  protected readonly sections: NavSection[] = [
    {
      items: [{ label: 'Tableau de bord', route: '/dashboard', icon: 'dashboard' }],
    },
    {
      title: 'GESTION',
      items: [
        { label: 'Professeurs', route: '/professeurs', icon: 'clients' },
        { label: 'Cours', route: '/cours', icon: 'book' },
        { label: 'Classes', route: '/classes', icon: 'teams' },
        { label: 'Affectations', route: '/affectations', icon: 'link' },
      ],
    },
    {
      title: 'POINTAGE',
      items: [
        { label: 'Séances', route: '/seances', icon: 'calendar' },
        { label: 'Pointages', route: '/pointages', icon: 'check-circle' },
        { label: 'Bornes', route: '/bornes', icon: 'qr-code' },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'Gestionnaires', route: '/gestionnaires', icon: 'shield' },
        { label: 'Facturation', route: '/facturation', icon: 'receipt' },
        { label: 'Paramétrage', route: '/parametrage', icon: 'settings' },
      ],
    },
  ];
}
