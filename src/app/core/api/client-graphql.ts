import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, InjectionToken, Injector, inject } from '@angular/core';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { lireUrlApi } from '../config/config-execution';
import { RAFRAICHISSEUR_SESSION, StockageJeton } from '../auth/jeton-acces';

export const URL_API = new InjectionToken<string>('URL_API', {
  providedIn: 'root',
  factory: lireUrlApi,
});

export interface DetailsErreur {
  detail?: string;
  reessayerDansSecondes?: number;
}

export class ErreurApi extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details: DetailsErreur = {},
  ) {
    super(message);
  }
}

/** `publique` : opération sans connexion (pas de jeton, pas de renouvellement automatique). */
export interface OptionsRequete {
  publique?: boolean;
}

interface ErreurGraphql {
  message: string;
  extensions?: { code?: string } & DetailsErreur;
}

interface ReponseGraphql<T> {
  data?: T | null;
  errors?: ErreurGraphql[];
}

const MESSAGE_RESEAU = 'Impossible de joindre le serveur. Vérifiez votre connexion.';
const MESSAGE_INCONNU = "Une erreur inattendue s'est produite.";

@Injectable({ providedIn: 'root' })
export class ClientGraphql {
  private readonly http = inject(HttpClient);
  private readonly url = inject(URL_API);
  private readonly stockage = inject(StockageJeton);
  private readonly injector = inject(Injector);

  /** Une session expirée est renouvelée une seule fois, puis l'opération est rejouée. */
  executer<T>(
    requete: string,
    variables: Record<string, unknown> = {},
    options: OptionsRequete = {},
  ): Observable<T> {
    return this.envoyer<T>(requete, variables, options).pipe(
      catchError((erreur: ErreurApi) => {
        const rafraichir = options.publique
          ? null
          : this.injector.get(RAFRAICHISSEUR_SESSION, null);
        if (erreur.code !== 'NON_AUTHENTIFIE' || !rafraichir) return throwError(() => erreur);
        return rafraichir().pipe(switchMap(() => this.envoyer<T>(requete, variables, options)));
      }),
    );
  }

  private envoyer<T>(
    requete: string,
    variables: Record<string, unknown>,
    options: OptionsRequete,
  ): Observable<T> {
    const jeton = this.stockage.jeton();
    const entetes = jeton && !options.publique ? { Authorization: `Bearer ${jeton}` } : undefined;
    return this.http
      .post<ReponseGraphql<T>>(
        this.url,
        { query: requete, variables },
        { headers: entetes, withCredentials: true },
      )
      .pipe(
        map((reponse) => {
          if (reponse.errors?.length) throw this.depuisErreurGraphql(reponse.errors[0]);
          return reponse.data as T;
        }),
        catchError((erreur: unknown) => throwError(() => this.traduire(erreur))),
      );
  }

  private traduire(erreur: unknown): ErreurApi {
    if (erreur instanceof ErreurApi) return erreur;
    if (erreur instanceof HttpErrorResponse) {
      if (erreur.status === 0) return new ErreurApi('RESEAU', MESSAGE_RESEAU);
      const corps = erreur.error as ReponseGraphql<unknown> | null;
      if (corps?.errors?.length) return this.depuisErreurGraphql(corps.errors[0]);
    }
    return new ErreurApi('INCONNUE', MESSAGE_INCONNU);
  }

  private depuisErreurGraphql(erreur: ErreurGraphql): ErreurApi {
    const { code, detail, reessayerDansSecondes } = erreur.extensions ?? {};
    return new ErreurApi(code ?? 'INCONNUE', erreur.message, { detail, reessayerDansSecondes });
  }
}
