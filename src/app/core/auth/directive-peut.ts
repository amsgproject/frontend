import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { ActionPermission, ServicePermissions, PermissionSubject } from './service-permissions';

/** `<button *appCan="['create', 'Utilisateur']">` : affiche l'élément seulement si le droit existe. */
@Directive({ selector: '[appCan]', standalone: true })
export class CanDirective {
  private readonly permissions = inject(ServicePermissions);
  private readonly modele = inject(TemplateRef);
  private readonly conteneur = inject(ViewContainerRef);
  private affiche = false;

  readonly appCan = input.required<readonly [ActionPermission, PermissionSubject]>();

  constructor() {
    effect(() => {
      const [action, subject] = this.appCan();
      const allowed = this.permissions.can(action, subject);
      if (allowed && !this.affiche) {
        this.conteneur.createEmbeddedView(this.modele);
      } else if (!allowed && this.affiche) {
        this.conteneur.clear();
      }
      this.affiche = allowed;
    });
  }
}
