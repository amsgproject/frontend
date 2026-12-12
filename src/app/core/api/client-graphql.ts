import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, InjectionToken, Injector, inject } from '@angular/core';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { readApiUrl } from '../config/config-execution';
import { RAFRAICHISSEUR_SESSION, TokenStorage } from '../auth/jeton-acces';

export const URL_API = new InjectionToken<string>('URL_API', {
  providedIn: 'root',
  factory: readApiUrl,
});

export interface ErrorDetails {
  detail?: string;
  retryInSeconds?: number;
}

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details: ErrorDetails = {},
  ) {
    super(message);
  }
}

/** `publique` : opération sans connexion (pas de jeton, pas de renouvellement automatique). */
export interface OptionsRequete {
  publique?: boolean;
}

interface GraphqlError {
  message: string;
  extensions?: { code?: string } & ErrorDetails;
}

interface GraphqlResponse<T> {
  data?: T | null;
  errors?: GraphqlError[];
}

const MESSAGE_RESEAU = 'Impossible de joindre le serveur. Vérifiez votre connexion.';
const MESSAGE_INCONNU = "Une erreur inattendue s'est produite.";

@Injectable({ providedIn: 'root' })
export class ClientGraphql {
  private readonly http = inject(HttpClient);
  private readonly url = inject(URL_API);
  private readonly stockage = inject(TokenStorage);
  private readonly injector = inject(Injector);

  /** Une session expirée est renouvelée une seule fois, puis l'opération est rejouée. */
  run<T>(
    requete: string,
    variables: Record<string, unknown> = {},
    options: OptionsRequete = {},
  ): Observable<T> {
    return this.send<T>(requete, variables, options).pipe(
      catchError((error: ApiError) => {
        const refresh = options.publique ? null : this.injector.get(RAFRAICHISSEUR_SESSION, null);
        if (error.code !== 'NOT_AUTHENTICATED' || !refresh) return throwError(() => error);
        return refresh().pipe(switchMap(() => this.send<T>(requete, variables, options)));
      }),
    );
  }

  private send<T>(
    requete: string,
    variables: Record<string, unknown>,
    options: OptionsRequete,
  ): Observable<T> {
    const token = this.stockage.token();
    const entetes = token && !options.publique ? { Authorization: `Bearer ${token}` } : undefined;
    return this.http
      .post<GraphqlResponse<T>>(
        this.url,
        { query: requete, variables },
        { headers: entetes, withCredentials: true },
      )
      .pipe(
        map((response) => {
          if (response.errors?.length) throw this.fromGraphqlError(response.errors[0]);
          return response.data as T;
        }),
        catchError((error: unknown) => throwError(() => this.traduire(error))),
      );
  }

  private traduire(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return new ApiError('RESEAU', MESSAGE_RESEAU);
      const body = error.error as GraphqlResponse<unknown> | null;
      if (body?.errors?.length) return this.fromGraphqlError(body.errors[0]);
    }
    return new ApiError('INCONNUE', MESSAGE_INCONNU);
  }

  private fromGraphqlError(error: GraphqlError): ApiError {
    const { code, detail, retryInSeconds } = error.extensions ?? {};
    return new ApiError(code ?? 'INCONNUE', error.message, { detail, retryInSeconds });
  }
}
