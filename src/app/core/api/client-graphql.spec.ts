import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { RAFRAICHISSEUR_SESSION, TokenStorage } from '../auth/jeton-acces';
import { ClientGraphql, ApiError, URL_API } from './client-graphql';

describe('ClientGraphql', () => {
  let client: ClientGraphql;
  let http: HttpTestingController;
  const URL = 'http://api.test/graphql';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: URL_API, useValue: URL },
      ],
    });
    client = TestBed.inject(ClientGraphql);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envoie la requête et les variables puis renvoie les données', () => {
    let result: unknown;
    client.run('query { x }', { a: 1 }).subscribe((data) => (result = data));

    const requete = http.expectOne(URL);
    expect(requete.request.body).toEqual({ query: 'query { x }', variables: { a: 1 } });
    requete.flush({ data: { x: 42 } });

    expect(result).toEqual({ x: 42 });
  });

  it('transforme une erreur GraphQL en ErreurApi avec son code et son message', () => {
    let error: ApiError | undefined;
    client.run('query { x }').subscribe({ error: (e: ApiError) => (error = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'E-mail déjà utilisé', extensions: { code: 'EMAIL_ALREADY_USED' } }],
    });

    expect(error).toBeInstanceOf(ApiError);
    expect(error?.code).toBe('EMAIL_ALREADY_USED');
    expect(error?.message).toBe('E-mail déjà utilisé');
  });

  it("lit l'erreur GraphQL renvoyée avec un statut HTTP 400", () => {
    let error: ApiError | undefined;
    client.run('mutation { x }').subscribe({ error: (e: ApiError) => (error = e) });

    http
      .expectOne(URL)
      .flush(
        { errors: [{ message: 'Rôle inconnu', extensions: { code: 'BAD_USER_INPUT' } }] },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(error?.code).toBe('BAD_USER_INPUT');
    expect(error?.message).toBe('Rôle inconnu');
  });

  it('signale un serveur injoignable avec un message en français', () => {
    let error: ApiError | undefined;
    client.run('query { x }').subscribe({ error: (e: ApiError) => (error = e) });

    http.expectOne(URL).error(new ProgressEvent('error'), { status: 0 });

    expect(error?.code).toBe('RESEAU');
    expect(error?.message).toContain('Impossible de joindre le serveur');
  });

  it('renvoie une erreur générique pour une réponse inattendue', () => {
    let error: ApiError | undefined;
    client.run('query { x }').subscribe({ error: (e: ApiError) => (error = e) });

    http.expectOne(URL).flush('boom', { status: 500, statusText: 'Server Error' });

    expect(error?.code).toBe('INCONNUE');
  });
});

describe('ClientGraphql — session', () => {
  const URL = 'http://api.test/graphql';
  let client: ClientGraphql;
  let http: HttpTestingController;
  let stockage: TokenStorage;
  let refresh: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    refresh = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: URL_API, useValue: URL },
        { provide: RAFRAICHISSEUR_SESSION, useValue: refresh },
      ],
    });
    client = TestBed.inject(ClientGraphql);
    http = TestBed.inject(HttpTestingController);
    stockage = TestBed.inject(TokenStorage);
  });

  afterEach(() => http.verify());

  it('envoie le jeton d’accès et le cookie de session', () => {
    stockage.token.set('jwt-1');
    client.run('query { x }').subscribe();

    const requete = http.expectOne(URL);
    expect(requete.request.headers.get('Authorization')).toBe('Bearer jwt-1');
    expect(requete.request.withCredentials).toBe(true);
    requete.flush({ data: {} });
  });

  it('n’envoie pas le jeton pour une opération publique', () => {
    stockage.token.set('jwt-1');
    client.run('mutation { login }', {}, { publique: true }).subscribe();

    const requete = http.expectOne(URL);
    expect(requete.request.headers.has('Authorization')).toBe(false);
    requete.flush({ data: {} });
  });

  it('renouvelle la session puis rejoue l’opération quand le jeton est expiré', () => {
    stockage.token.set('expire');
    refresh.mockImplementation(() => {
      stockage.token.set('neuf');
      return of(undefined);
    });
    let result: unknown;
    client.run('query { x }').subscribe((d) => (result = d));

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NOT_AUTHENTICATED' } }],
    });
    const rejeu = http.expectOne(URL);
    expect(rejeu.request.headers.get('Authorization')).toBe('Bearer neuf');
    rejeu.flush({ data: { x: 1 } });

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ x: 1 });
  });

  it('ne rejoue qu’une fois : une deuxième erreur d’authentification est remontée', () => {
    refresh.mockReturnValue(of(undefined));
    let error: ApiError | undefined;
    client.run('query { x }').subscribe({ error: (e: ApiError) => (error = e) });

    const refusal = {
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NOT_AUTHENTICATED' } }],
    };
    http.expectOne(URL).flush(refusal);
    http.expectOne(URL).flush(refusal);

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(error?.code).toBe('NOT_AUTHENTICATED');
  });

  it('remonte l’erreur quand le renouvellement échoue', () => {
    refresh.mockReturnValue(throwError(() => new ApiError('INVALID_SESSION', 'expirée')));
    let error: ApiError | undefined;
    client.run('query { x }').subscribe({ error: (e: ApiError) => (error = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NOT_AUTHENTICATED' } }],
    });

    expect(error?.code).toBe('INVALID_SESSION');
  });

  it('ne tente aucun renouvellement pour une opération publique', () => {
    let error: ApiError | undefined;
    client
      .run('mutation { refreshSession }', {}, { publique: true })
      .subscribe({ error: (e: ApiError) => (error = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NOT_AUTHENTICATED' } }],
    });

    expect(refresh).not.toHaveBeenCalled();
    expect(error?.code).toBe('NOT_AUTHENTICATED');
  });

  it('transmet le délai d’attente et le détail renvoyés par l’API', () => {
    let error: ApiError | undefined;
    client
      .run('mutation { x }', {}, { publique: true })
      .subscribe({ error: (e: ApiError) => (error = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'trop', extensions: { code: 'TOO_MANY_REQUESTS', retryInSeconds: 42 } }],
    });

    expect(error?.details.retryInSeconds).toBe(42);
  });
});
