import { ErreurApi } from './client-graphql';

/** Texte affiché à l'utilisateur pour une erreur de l'API. */
export function messageErreur(erreur: unknown): string {
  if (!(erreur instanceof ErreurApi)) return "Une erreur inattendue s'est produite.";
  if (erreur.code === 'TROP_DE_REQUETES') {
    const secondes = erreur.details.reessayerDansSecondes;
    return secondes
      ? `Trop de tentatives. Réessayez dans ${secondes} seconde${secondes > 1 ? 's' : ''}.`
      : 'Trop de tentatives. Réessayez dans quelques instants.';
  }
  if (erreur.code === 'MOT_DE_PASSE_FAIBLE' && erreur.details.detail) {
    return `Mot de passe refusé : ${erreur.details.detail}.`;
  }
  return erreur.message;
}
