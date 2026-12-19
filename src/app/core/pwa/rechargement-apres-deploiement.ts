import { NavigationError } from '@angular/router';

const CLE = 'rechargement-apres-deploiement';
const DELAI_MS = 10_000;

/** Erreur levée par le navigateur quand un fichier JS d'une page (chunk) n'existe plus. */
export function isChunkLoadError(erreur: unknown): boolean {
  const message = erreur instanceof Error ? erreur.message : String(erreur);
  return /dynamically imported module|Importing a module script failed|Loading chunk/i.test(
    message,
  );
}

/**
 * Après un déploiement, un onglet déjà ouvert réclame les anciens chunks (404) :
 * la navigation échoue sans rien afficher. On recharge la page vers l'adresse visée
 * pour récupérer la nouvelle version, une seule fois par fenêtre de 10 s pour éviter
 * une boucle si le serveur est réellement indisponible.
 */
export function rechargerSiNouvelleVersion(evenement: NavigationError): void {
  if (!isChunkLoadError(evenement.error)) return;
  const stockage = globalThis.sessionStorage;
  const dernier = Number(stockage?.getItem(CLE) ?? 0);
  if (Date.now() - dernier < DELAI_MS) return;
  stockage?.setItem(CLE, String(Date.now()));
  globalThis.location.assign(evenement.url);
}
