import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ClientGraphql, ErreurApi, URL_API } from './client-graphql';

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
    let resultat: unknown;
    client.executer('query { x }', { a: 1 }).subscribe((donnees) => (resultat = donnees));

    const requete = http.expectOne(URL);
    expect(requete.request.body).toEqual({ query: 'query { x }', variables: { a: 1 } });
    requete.flush({ data: { x: 42 } });

    expect(resultat).toEqual({ x: 42 });
  });

  it('transforme une erreur GraphQL en ErreurApi avec son code et son message', () => {
    let erreur: ErreurApi | undefined;
    client.executer('query { x }').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'E-mail déjà utilisé', extensions: { code: 'EMAIL_DEJA_UTILISE' } }],
    });

    expect(erreur).toBeInstanceOf(ErreurApi);
    expect(erreur?.code).toBe('EMAIL_DEJA_UTILISE');
    expect(erreur?.message).toBe('E-mail déjà utilisé');
  });

  it("lit l'erreur GraphQL renvoyée avec un statut HTTP 400", () => {
    let erreur: ErreurApi | undefined;
    client.executer('mutation { x }').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http
      .expectOne(URL)
      .flush(
        { errors: [{ message: 'Rôle inconnu', extensions: { code: 'BAD_USER_INPUT' } }] },
        { status: 400, statusText: 'Bad Request' },
      );

    expect(erreur?.code).toBe('BAD_USER_INPUT');
    expect(erreur?.message).toBe('Rôle inconnu');
  });

  it('signale un serveur injoignable avec un message en français', () => {
    let erreur: ErreurApi | undefined;
    client.executer('query { x }').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http.expectOne(URL).error(new ProgressEvent('error'), { status: 0 });

    expect(erreur?.code).toBe('RESEAU');
    expect(erreur?.message).toContain('Impossible de joindre le serveur');
  });

  it('renvoie une erreur générique pour une réponse inattendue', () => {
    let erreur: ErreurApi | undefined;
    client.executer('query { x }').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http.expectOne(URL).flush('boom', { status: 500, statusText: 'Server Error' });

    expect(erreur?.code).toBe('INCONNUE');
  });
});
