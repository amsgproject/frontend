import { Injectable, computed, inject } from '@angular/core';
import { MongoAbility, RawRuleOf, createMongoAbility } from '@casl/ability';
import { AuthenticationService } from './service-authentification';

export type ActionPermission =
  'manage' | 'read' | 'create' | 'update' | 'delete' | 'activate' | 'validate';

export type PermissionSubject =
  | 'all'
  | 'User'
  | 'Teacher'
  | 'Course'
  | 'SchoolClass'
  | 'Program'
  | 'Assignment'
  | 'TeachingSession'
  | 'Clocking'
  | 'Invoice'
  | 'Terminal'
  | 'Setting'
  | 'AcademicYear'
  | 'Room';

type Rights = MongoAbility<[ActionPermission, PermissionSubject]>;

/**
 * Masquer une action n'est qu'un confort : l'API refuse de toute façon.
 * Les règles viennent de l'API (`moi.permissions`), jamais écrites côté front.
 */
@Injectable({ providedIn: 'root' })
export class ServicePermissions {
  private readonly auth = inject(AuthenticationService);

  private readonly rights = computed<Rights>(() => {
    const user = this.auth.user();
    return createMongoAbility<Rights>(user ? this.readRules(user.permissions) : []);
  });

  can(action: ActionPermission, subject: PermissionSubject): boolean {
    return this.rights().can(action, subject);
  }

  private readRules(json: string): RawRuleOf<Rights>[] {
    try {
      const rules: unknown = JSON.parse(json);
      return Array.isArray(rules) ? (rules as RawRuleOf<Rights>[]) : [];
    } catch {
      return [];
    }
  }
}
