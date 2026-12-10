import { Injectable, InjectionToken, signal } from '@angular/core';
import { Observable } from 'rxjs';

/** Le jeton d'accès reste en mémoire : jamais dans le stockage local, que n'importe quel script lit. */
@Injectable({ providedIn: 'root' })
export class StockageJeton {
  readonly jeton = signal<string | null>(null);
}

/** Renouvelle la session ; fourni par le service d'authentification (évite une dépendance circulaire). */
export const RAFRAICHISSEUR_SESSION = new InjectionToken<() => Observable<void>>(
  'RAFRAICHISSEUR_SESSION',
);
