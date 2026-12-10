import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ServiceAuthentification } from './service-authentification';
import { ActionPermission, ServicePermissions, SujetPermission } from './service-permissions';

/** Page réservée aux connectés dont le mot de passe n'est plus temporaire. */
export const gardeAuthentifie: CanActivateFn = (_route, etat) => {
  const utilisateur = inject(ServiceAuthentification).utilisateur();
  const routeur = inject(Router);
  if (!utilisateur) {
    return routeur.createUrlTree(['/connexion'], { queryParams: { retour: etat.url } });
  }
  return utilisateur.doitChangerMotDePasse
    ? routeur.createUrlTree(['/changer-mot-de-passe'])
    : true;
};

/** Page réservée aux connectés, même avec un mot de passe temporaire (changement de mot de passe). */
export const gardeConnecte: CanActivateFn = () =>
  inject(ServiceAuthentification).connecte() || inject(Router).createUrlTree(['/connexion']);

/** Pages publiques (connexion, mot de passe oublié) : un connecté est renvoyé vers l'application. */
export const gardeInvite: CanActivateFn = () => {
  const utilisateur = inject(ServiceAuthentification).utilisateur();
  if (!utilisateur) return true;
  return inject(Router).createUrlTree([
    utilisateur.doitChangerMotDePasse ? '/changer-mot-de-passe' : '/dashboard',
  ]);
};

/** Confort d'affichage : l'API refuse de toute façon une action non permise. */
export const gardePermission =
  (action: ActionPermission, sujet: SujetPermission): CanActivateFn =>
  () =>
    inject(ServicePermissions).peut(action, sujet) || inject(Router).createUrlTree(['/dashboard']);
