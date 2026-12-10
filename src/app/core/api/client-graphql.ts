import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

export const URL_API = new InjectionToken<string>('URL_API', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000/graphql',
});

export class ErreurApi extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

interface ErreurGraphql {
  message: string;
  extensions?: { code?: string };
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

  executer<T>(requete: string, variables: Record<string, unknown> = {}): Observable<T> {
    return this.http.post<ReponseGraphql<T>>(this.url, { query: requete, variables }).pipe(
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
    return new ErreurApi(erreur.extensions?.code ?? 'INCONNUE', erreur.message);
  }
}
