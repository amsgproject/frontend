import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { ActionPermission, ServicePermissions, SujetPermission } from './service-permissions';

/** `<button *appPeut="['create', 'Utilisateur']">` : affiche l'élément seulement si le droit existe. */
@Directive({ selector: '[appPeut]', standalone: true })
export class DirectivePeut {
  private readonly permissions = inject(ServicePermissions);
  private readonly modele = inject(TemplateRef);
  private readonly conteneur = inject(ViewContainerRef);
  private affiche = false;

  readonly appPeut = input.required<readonly [ActionPermission, SujetPermission]>();

  constructor() {
    effect(() => {
      const [action, sujet] = this.appPeut();
      const autorise = this.permissions.peut(action, sujet);
      if (autorise && !this.affiche) {
        this.conteneur.createEmbeddedView(this.modele);
      } else if (!autorise && this.affiche) {
        this.conteneur.clear();
      }
      this.affiche = autorise;
    });
  }
}
