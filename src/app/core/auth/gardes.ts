import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { homeRoute } from './accueil';
import { AuthenticationService } from './service-authentification';
import { ActionPermission, ServicePermissions, PermissionSubject } from './service-permissions';

/** Page réservée aux connectés dont le mot de passe n'est plus temporaire. */
export const authenticatedGuard: CanActivateFn = (_route, etat) => {
  const user = inject(AuthenticationService).user();
  const routeur = inject(Router);
  if (!user) {
    return routeur.createUrlTree(['/connexion'], { queryParams: { retour: etat.url } });
  }
  return user.mustChangePassword ? routeur.createUrlTree(['/changer-mot-de-passe']) : true;
};

/** Page réservée aux connectés, même avec un mot de passe temporaire (changement de mot de passe). */
export const loggedInGuard: CanActivateFn = () =>
  inject(AuthenticationService).loggedIn() || inject(Router).createUrlTree(['/connexion']);

/** Pages publiques (connexion, mot de passe oublié) : un connecté est renvoyé vers l'application. */
export const guestGuard: CanActivateFn = () => {
  const user = inject(AuthenticationService).user();
  if (!user) return true;
  return inject(Router).createUrlTree([homeRoute(user)]);
};

/** Espace mobile du professeur (l'admin peut l'essayer) : les autres rôles retournent à leur page d'accueil. */
export const teacherAreaGuard: CanActivateFn = () => {
  const user = inject(AuthenticationService).user();
  if (user && (user.role === 'TEACHER' || user.role === 'ADMIN')) return true;
  return inject(Router).createUrlTree([user ? homeRoute(user) : '/connexion']);
};

/** Confort d'affichage : l'API refuse de toute façon une action non permise. */
export const permissionGuard =
  (action: ActionPermission, subject: PermissionSubject): CanActivateFn =>
  () =>
    inject(ServicePermissions).can(action, subject) || inject(Router).createUrlTree(['/dashboard']);
