import { ApiError } from './client-graphql';

/** Texte affiché à l'utilisateur pour une erreur de l'API. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Une erreur inattendue s'est produite.";
  if (error.code === 'TOO_MANY_REQUESTS') {
    const seconds = error.details.retryInSeconds;
    return seconds
      ? `Trop de tentatives. Réessayez dans ${seconds} seconde${seconds > 1 ? 's' : ''}.`
      : 'Trop de tentatives. Réessayez dans quelques instants.';
  }
  if (error.code === 'WEAK_PASSWORD' && error.details.detail) {
    return `Mot de passe refusé : ${error.details.detail}.`;
  }
  return error.message;
}
