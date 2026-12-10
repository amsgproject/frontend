import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { Sidebar } from '../sidebar/sidebar';

/** Coque de l'application connectée : menu latéral et zone de travail. */
@Component({
  selector: 'app-coque',
  standalone: true,
  imports: [RouterOutlet, Sidebar, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coque.html',
})
export class Coque {
  private readonly auth = inject(ServiceAuthentification);
  private readonly routeur = inject(Router);

  protected readonly mobileMenuOpen = signal(false);

  constructor() {
    // Session expirée ou fermée ailleurs : retour à la connexion.
    effect(() => {
      if (!this.auth.connecte()) void this.routeur.navigate(['/connexion']);
    });
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
