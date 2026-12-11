const URL_API_PAR_DEFAUT = 'http://localhost:3000/graphql';

declare global {
  interface Window {
    __CONFIG__?: { apiUrl?: string };
  }
}

/** Adresse de l'API GraphQL, lue dans `config.js` pour changer d'environnement sans reconstruire. */
export function lireUrlApi(): string {
  const url = typeof window === 'undefined' ? undefined : window.__CONFIG__?.apiUrl;
  return url?.trim() || URL_API_PAR_DEFAUT;
}
