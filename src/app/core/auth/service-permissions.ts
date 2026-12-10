import { Injectable, computed, inject } from '@angular/core';
import { MongoAbility, RawRuleOf, createMongoAbility } from '@casl/ability';
import { ServiceAuthentification } from './service-authentification';

export type ActionPermission =
  'manage' | 'read' | 'create' | 'update' | 'delete' | 'activer' | 'valider';

export type SujetPermission =
  | 'all'
  | 'Utilisateur'
  | 'Professeur'
  | 'Cours'
  | 'Classe'
  | 'Affectation'
  | 'Seance'
  | 'Pointage'
  | 'Facture'
  | 'Borne'
  | 'Parametre';

type Droits = MongoAbility<[ActionPermission, SujetPermission]>;

/**
 * Masquer une action n'est qu'un confort : l'API refuse de toute façon.
 * Les règles viennent de l'API (`moi.permissions`), jamais écrites côté front.
 */
@Injectable({ providedIn: 'root' })
export class ServicePermissions {
  private readonly auth = inject(ServiceAuthentification);

  private readonly droits = computed<Droits>(() => {
    const utilisateur = this.auth.utilisateur();
    return createMongoAbility<Droits>(utilisateur ? this.lireRegles(utilisateur.permissions) : []);
  });

  peut(action: ActionPermission, sujet: SujetPermission): boolean {
    return this.droits().can(action, sujet);
  }

  private lireRegles(json: string): RawRuleOf<Droits>[] {
    try {
      const regles: unknown = JSON.parse(json);
      return Array.isArray(regles) ? (regles as RawRuleOf<Droits>[]) : [];
    } catch {
      return [];
    }
  }
}
