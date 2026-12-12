import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';
import { ClientGraphql } from '../api/client-graphql';
import { LoginResult, ProfileInput, LoggedInUser } from './auth.model';
import { TokenStorage } from './jeton-acces';

const SESSION_FIELDS = `
  accessToken
  expiresIn
  user { id email firstName lastName role mustChangePassword permissions }
`;

const LOGIN_MUTATION = `
  mutation Connexion($input: LoginInput!) {
    login(input: $input) { ${SESSION_FIELDS} }
  }`;

const UPDATE_PROFILE_MUTATION = `
  mutation ($input: UpdateMyProfileInput!) {
    updateMyProfile(input: $input) { id email firstName lastName role mustChangePassword permissions }
  }`;

const REFRESH_MUTATION = `mutation { refreshSession { ${SESSION_FIELDS} } }`;

const CHANGE_PASSWORD_MUTATION = `
  mutation ($oldPassword: String, $newPassword: String!) {
    changeMyPassword(oldPassword: $oldPassword, newPassword: $newPassword) { ${SESSION_FIELDS} }
  }`;

@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly client = inject(ClientGraphql);
  private readonly stockage = inject(TokenStorage);
  private refreshInProgress?: Observable<void>;

  readonly user = signal<LoggedInUser | null>(null);
  readonly loggedIn = computed(() => this.user() !== null);

  /** Au démarrage : le cookie de rafraîchissement permet de survivre à un rechargement de page. */
  restaurer(): Promise<void> {
    return firstValueFrom(this.refresh().pipe(catchError(() => of(undefined))));
  }

  login(email: string, password: string): Observable<LoggedInUser> {
    return this.client
      .run<{
        login: LoginResult;
      }>(LOGIN_MUTATION, { input: { email, password } }, { publique: true })
      .pipe(
        tap((data) => this.apply(data.login)),
        map((data) => data.login.user),
      );
  }

  /** Un seul renouvellement à la fois : les requêtes simultanées attendent le même. */
  refresh(): Observable<void> {
    this.refreshInProgress ??= this.client
      .run<{ refreshSession: LoginResult }>(REFRESH_MUTATION, {}, { publique: true })
      .pipe(
        tap((data) => this.apply(data.refreshSession)),
        map(() => undefined),
        catchError((error: unknown) => {
          this.vider();
          return throwError(() => error);
        }),
        finalize(() => (this.refreshInProgress = undefined)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.refreshInProgress;
  }

  logout(): Observable<void> {
    return this.client.run<unknown>('mutation { logout }', {}, { publique: true }).pipe(
      catchError(() => of(null)),
      tap(() => this.vider()),
      map(() => undefined),
    );
  }

  changeMyPassword(oldPassword: string | null, newPassword: string): Observable<LoggedInUser> {
    return this.client
      .run<{
        changeMyPassword: LoginResult;
      }>(CHANGE_PASSWORD_MUTATION, { oldPassword, newPassword })
      .pipe(
        tap((data) => this.apply(data.changeMyPassword)),
        map((data) => data.changeMyPassword.user),
      );
  }

  /** Prénom, nom, e-mail ; le mot de passe actuel n'est exigé que pour changer d'e-mail. */
  updateMyProfile(entry: ProfileInput): Observable<LoggedInUser> {
    return this.client
      .run<{ updateMyProfile: LoggedInUser }>(UPDATE_PROFILE_MUTATION, {
        input: entry,
      })
      .pipe(
        map((data) => data.updateMyProfile),
        tap((user) => this.user.set(user)),
      );
  }

  requestReset(email: string): Observable<void> {
    return this.client
      .run<unknown>(
        'mutation ($email: String!) { requestPasswordReset(email: $email) }',
        { email },
        { publique: true },
      )
      .pipe(map(() => undefined));
  }

  reset(token: string, newPassword: string): Observable<void> {
    return this.client
      .run<unknown>(
        'mutation ($token: String!, $newPassword: String!) { resetPassword(token: $token, newPassword: $newPassword) }',
        { token, newPassword: newPassword },
        { publique: true },
      )
      .pipe(map(() => undefined));
  }

  private apply(result: LoginResult): void {
    this.stockage.token.set(result.accessToken);
    this.user.set(result.user);
  }

  private vider(): void {
    this.stockage.token.set(null);
    this.user.set(null);
  }
}
