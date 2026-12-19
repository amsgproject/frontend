import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthenticationService } from '../../core/auth/service-authentification';
import {
  ActionPermission,
  ServicePermissions,
  PermissionSubject,
} from '../../core/auth/service-permissions';
import { NavItem, NavSection } from '../../core/models/time-tracker.model';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.html',
})
export class Sidebar {
  private readonly auth = inject(AuthenticationService);
  private readonly permissions = inject(ServicePermissions);
  private readonly routeur = inject(Router);

  readonly navigate = output<void>();

  protected readonly user = this.auth.user;
  protected readonly initiales = computed(() => {
    const u = this.user();
    return u ? `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase() : '';
  });
  protected readonly fullName = computed(() => {
    const u = this.user();
    return u ? `${u.firstName} ${u.lastName}` : '';
  });

  /** Entrées visibles selon les droits (confort : l'API refuse de toute façon). */
  protected readonly sections = computed<NavSection[]>(() =>
    SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => this.allowed(item)),
    })).filter((section) => section.items.length > 0),
  );

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.routeur.navigateByUrl('/connexion'));
  }

  private allowed(item: ItemMenu): boolean {
    return !item.droit || this.permissions.can(...item.droit);
  }
}

interface ItemMenu extends NavItem {
  droit?: [ActionPermission, PermissionSubject];
}
interface SectionMenu {
  title?: string;
  items: ItemMenu[];
}

const SECTIONS: SectionMenu[] = [
  {
    items: [{ label: 'Tableau de bord', route: '/dashboard', icon: 'dashboard' }],
  },
  {
    title: 'GESTION',
    items: [
      {
        label: 'Professeurs',
        route: '/professeurs',
        icon: 'clients',
        droit: ['read', 'Teacher'],
      },
      {
        label: 'Classes et cours',
        route: '/classes',
        icon: 'teams',
        droit: ['read', 'SchoolClass'],
      },
      {
        label: 'Emploi du temps',
        route: '/seances',
        icon: 'calendar',
        droit: ['read', 'SchoolClass'],
      },
      {
        label: 'Affectations',
        route: '/affectations',
        icon: 'link',
        droit: ['read', 'Assignment'],
      },
    ],
  },
  {
    title: 'POINTAGE',
    items: [
      {
        label: 'Pointages',
        route: '/pointages',
        icon: 'check-circle',
        droit: ['read', 'Clocking'],
      },
      { label: 'Terminaux', route: '/bornes', icon: 'qr-code', droit: ['read', 'Terminal'] },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      {
        label: 'Gestionnaires',
        route: '/gestionnaires',
        icon: 'shield',
        droit: ['read', 'User'],
      },
      { label: 'Facturation', route: '/facturation', icon: 'receipt', droit: ['read', 'Invoice'] },
      {
        label: 'Paramétrage',
        route: '/parametrage',
        icon: 'settings',
        droit: ['read', 'Setting'],
      },
      {
        label: 'Années scolaires',
        route: '/annees-scolaires',
        icon: 'calendar',
        droit: ['read', 'AcademicYear'],
      },
      {
        label: 'Salles',
        route: '/salles',
        icon: 'teams',
        droit: ['read', 'Room'],
      },
    ],
  },
];
