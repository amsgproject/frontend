const DEFAULT_API_URL = 'http://localhost:3000/graphql';

declare global {
  interface Window {
    __CONFIG__?: { apiUrl?: string };
  }
}

/** Adresse de l'API GraphQL, lue dans `config.js` pour changer d'environnement sans reconstruire. */
export function readApiUrl(): string {
  const url = typeof window === 'undefined' ? undefined : window.__CONFIG__?.apiUrl;
  return url?.trim() || DEFAULT_API_URL;
}
