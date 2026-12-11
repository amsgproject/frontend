import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';

/** Coque mobile du professeur : en-tête, contenu et barre d'onglets en bas, pensée pour le pouce. */
@Component({
  selector: 'app-teacher-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './teacher-shell.html',
})
export class TeacherShell {
  private readonly auth = inject(AuthenticationService);
  private readonly router = inject(Router);

  protected readonly user = this.auth.user;
  protected readonly initials = computed(() => {
    const user = this.user();
    return user ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase() : '';
  });

  constructor() {
    // Session expirée ou fermée ailleurs : retour à la connexion.
    effect(() => {
      if (!this.auth.loggedIn()) void this.router.navigate(['/connexion']);
    });
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigateByUrl('/connexion'));
  }
}
