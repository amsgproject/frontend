import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ClientGraphql, ErreurApi } from '../api/client-graphql';
import { StockageJeton } from './jeton-acces';
import { ServiceAuthentification } from './service-authentification';

const utilisateur = {
  id: 'u1',
  email: 'awa@ecole.sn',
  prenom: 'Awa',
  nom: 'Diop',
  role: 'ADMIN',
  doitChangerMotDePasse: false,
  permissions: '[]',
};
const session = (jeton = 'jwt') => ({ accessToken: jeton, expireDans: 900, utilisateur });

describe('ServiceAuthentification', () => {
  let executer: ReturnType<typeof vi.fn>;
  let service: ServiceAuthentification;
  let stockage: StockageJeton;

  beforeEach(() => {
    executer = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ClientGraphql, useValue: { executer } }],
    });
    service = TestBed.inject(ServiceAuthentification);
    stockage = TestBed.inject(StockageJeton);
  });

  it('connecte : garde le jeton en mémoire et expose l’utilisateur', () => {
    executer.mockReturnValue(of({ connexion: session('jeton-1') }));

    service.connexion('awa@ecole.sn', 'secret').subscribe();

    expect(executer.mock.calls[0][1]).toEqual({
      entree: { email: 'awa@ecole.sn', motDePasse: 'secret' },
    });
    expect(executer.mock.calls[0][2]).toEqual({ publique: true });
    expect(stockage.jeton()).toBe('jeton-1');
    expect(service.connecte()).toBe(true);
    expect(service.utilisateur()?.email).toBe('awa@ecole.sn');
  });

  it('ne garde rien quand la connexion échoue', () => {
    executer.mockReturnValue(throwError(() => new ErreurApi('IDENTIFIANTS_INVALIDES', 'non')));
    let erreur: ErreurApi | undefined;

    service.connexion('awa@ecole.sn', 'faux').subscribe({ error: (e: ErreurApi) => (erreur = e) });

    expect(erreur?.code).toBe('IDENTIFIANTS_INVALIDES');
    expect(service.connecte()).toBe(false);
    expect(stockage.jeton()).toBeNull();
  });

  it('restaure la session au démarrage grâce au cookie', async () => {
    executer.mockReturnValue(of({ rafraichirSession: session('restaure') }));

    await service.restaurer();

    expect(service.connecte()).toBe(true);
    expect(stockage.jeton()).toBe('restaure');
  });

  it('démarre déconnecté, sans erreur, quand il n’y a pas de session à restaurer', async () => {
    executer.mockReturnValue(throwError(() => new ErreurApi('SESSION_INVALIDE', 'expirée')));

    await expect(service.restaurer()).resolves.toBeUndefined();

    expect(service.connecte()).toBe(false);
  });

  it('partage un seul renouvellement entre des appels simultanés', () => {
    const reponse = new Subject<unknown>();
    executer.mockReturnValue(reponse as Observable<unknown>);

    service.rafraichir().subscribe();
    service.rafraichir().subscribe();
    reponse.next({ rafraichirSession: session() });
    reponse.complete();

    expect(executer).toHaveBeenCalledTimes(1);
  });

  it('autorise un nouveau renouvellement une fois le premier terminé', () => {
    executer.mockReturnValue(of({ rafraichirSession: session() }));

    service.rafraichir().subscribe();
    service.rafraichir().subscribe();

    expect(executer).toHaveBeenCalledTimes(2);
  });

  it('efface la session quand le renouvellement échoue', () => {
    executer.mockReturnValueOnce(of({ connexion: session() }));
    service.connexion('awa@ecole.sn', 'secret').subscribe();
    executer.mockReturnValueOnce(throwError(() => new ErreurApi('SESSION_INVALIDE', 'expirée')));

    service.rafraichir().subscribe({ error: () => undefined });

    expect(service.connecte()).toBe(false);
    expect(stockage.jeton()).toBeNull();
  });

  it('se déconnecte localement même si l’API est injoignable', () => {
    executer.mockReturnValueOnce(of({ connexion: session() }));
    service.connexion('awa@ecole.sn', 'secret').subscribe();
    executer.mockReturnValueOnce(throwError(() => new ErreurApi('RESEAU', 'hors ligne')));

    service.deconnexion().subscribe();

    expect(service.connecte()).toBe(false);
    expect(stockage.jeton()).toBeNull();
  });

  it('change le mot de passe et conserve la nouvelle session', () => {
    executer.mockReturnValue(
      of({
        changerMonMotDePasse: {
          ...session('apres'),
          utilisateur: { ...utilisateur, doitChangerMotDePasse: false },
        },
      }),
    );

    service.changerMonMotDePasse('ancien', 'nouveau-solide').subscribe();

    expect(executer.mock.calls[0][1]).toEqual({ ancien: 'ancien', nouveau: 'nouveau-solide' });
    expect(stockage.jeton()).toBe('apres');
  });

  it('envoie les demandes de mot de passe oublié comme opérations publiques', () => {
    executer.mockReturnValue(of({}));

    service.demanderReinitialisation('awa@ecole.sn').subscribe();
    service.reinitialiser('jeton', 'nouveau-solide').subscribe();

    expect(executer.mock.calls[0][2]).toEqual({ publique: true });
    expect(executer.mock.calls[1][1]).toEqual({ jeton: 'jeton', nouveau: 'nouveau-solide' });
    expect(executer.mock.calls[1][2]).toEqual({ publique: true });
  });
});
