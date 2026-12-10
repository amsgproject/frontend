import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { RAFRAICHISSEUR_SESSION, StockageJeton } from '../auth/jeton-acces';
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

describe('ClientGraphql — session', () => {
  const URL = 'http://api.test/graphql';
  let client: ClientGraphql;
  let http: HttpTestingController;
  let stockage: StockageJeton;
  let rafraichir: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    rafraichir = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: URL_API, useValue: URL },
        { provide: RAFRAICHISSEUR_SESSION, useValue: rafraichir },
      ],
    });
    client = TestBed.inject(ClientGraphql);
    http = TestBed.inject(HttpTestingController);
    stockage = TestBed.inject(StockageJeton);
  });

  afterEach(() => http.verify());

  it('envoie le jeton d’accès et le cookie de session', () => {
    stockage.jeton.set('jwt-1');
    client.executer('query { x }').subscribe();

    const requete = http.expectOne(URL);
    expect(requete.request.headers.get('Authorization')).toBe('Bearer jwt-1');
    expect(requete.request.withCredentials).toBe(true);
    requete.flush({ data: {} });
  });

  it('n’envoie pas le jeton pour une opération publique', () => {
    stockage.jeton.set('jwt-1');
    client.executer('mutation { connexion }', {}, { publique: true }).subscribe();

    const requete = http.expectOne(URL);
    expect(requete.request.headers.has('Authorization')).toBe(false);
    requete.flush({ data: {} });
  });

  it('renouvelle la session puis rejoue l’opération quand le jeton est expiré', () => {
    stockage.jeton.set('expire');
    rafraichir.mockImplementation(() => {
      stockage.jeton.set('neuf');
      return of(undefined);
    });
    let resultat: unknown;
    client.executer('query { x }').subscribe((d) => (resultat = d));

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NON_AUTHENTIFIE' } }],
    });
    const rejeu = http.expectOne(URL);
    expect(rejeu.request.headers.get('Authorization')).toBe('Bearer neuf');
    rejeu.flush({ data: { x: 1 } });

    expect(rafraichir).toHaveBeenCalledTimes(1);
    expect(resultat).toEqual({ x: 1 });
  });

  it('ne rejoue qu’une fois : une deuxième erreur d’authentification est remontée', () => {
    rafraichir.mockReturnValue(of(undefined));
    let erreur: ErreurApi | undefined;
    client.executer('query { x }').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    const refus = {
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NON_AUTHENTIFIE' } }],
    };
    http.expectOne(URL).flush(refus);
    http.expectOne(URL).flush(refus);

    expect(rafraichir).toHaveBeenCalledTimes(1);
    expect(erreur?.code).toBe('NON_AUTHENTIFIE');
  });

  it('remonte l’erreur quand le renouvellement échoue', () => {
    rafraichir.mockReturnValue(throwError(() => new ErreurApi('SESSION_INVALIDE', 'expirée')));
    let erreur: ErreurApi | undefined;
    client.executer('query { x }').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NON_AUTHENTIFIE' } }],
    });

    expect(erreur?.code).toBe('SESSION_INVALIDE');
  });

  it('ne tente aucun renouvellement pour une opération publique', () => {
    let erreur: ErreurApi | undefined;
    client
      .executer('mutation { rafraichirSession }', {}, { publique: true })
      .subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [{ message: 'non', extensions: { code: 'NON_AUTHENTIFIE' } }],
    });

    expect(rafraichir).not.toHaveBeenCalled();
    expect(erreur?.code).toBe('NON_AUTHENTIFIE');
  });

  it('transmet le délai d’attente et le détail renvoyés par l’API', () => {
    let erreur: ErreurApi | undefined;
    client
      .executer('mutation { x }', {}, { publique: true })
      .subscribe({ error: (e: ErreurApi) => (erreur = e) });

    http.expectOne(URL).flush({
      data: null,
      errors: [
        { message: 'trop', extensions: { code: 'TROP_DE_REQUETES', reessayerDansSecondes: 42 } },
      ],
    });

    expect(erreur?.details.reessayerDansSecondes).toBe(42);
  });
});
