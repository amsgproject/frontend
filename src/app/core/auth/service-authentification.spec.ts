import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ClientGraphql, ApiError } from '../api/client-graphql';
import { TokenStorage } from './jeton-acces';
import { AuthenticationService } from './service-authentification';

const user = {
  id: 'u1',
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Diop',
  role: 'ADMIN',
  mustChangePassword: false,
  permissions: '[]',
};
const session = (token = 'jwt') => ({ accessToken: token, expiresIn: 900, user });

describe('ServiceAuthentification', () => {
  let run: ReturnType<typeof vi.fn>;
  let service: AuthenticationService;
  let stockage: TokenStorage;

  beforeEach(() => {
    run = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ClientGraphql, useValue: { run } }],
    });
    service = TestBed.inject(AuthenticationService);
    stockage = TestBed.inject(TokenStorage);
  });

  it('connecte : garde le jeton en mémoire et expose l’utilisateur', () => {
    run.mockReturnValue(of({ login: session('jeton-1') }));

    service.login('awa@ecole.sn', 'secret').subscribe();

    expect(run.mock.calls[0][1]).toEqual({
      input: { email: 'awa@ecole.sn', password: 'secret' },
    });
    expect(run.mock.calls[0][2]).toEqual({ publique: true });
    expect(stockage.token()).toBe('jeton-1');
    expect(service.loggedIn()).toBe(true);
    expect(service.user()?.email).toBe('awa@ecole.sn');
  });

  it('ne garde rien quand la connexion échoue', () => {
    run.mockReturnValue(throwError(() => new ApiError('INVALID_CREDENTIALS', 'non')));
    let error: ApiError | undefined;

    service.login('awa@ecole.sn', 'faux').subscribe({ error: (e: ApiError) => (error = e) });

    expect(error?.code).toBe('INVALID_CREDENTIALS');
    expect(service.loggedIn()).toBe(false);
    expect(stockage.token()).toBeNull();
  });

  it('restaure la session au démarrage grâce au cookie', async () => {
    run.mockReturnValue(of({ refreshSession: session('restaure') }));

    await service.restaurer();

    expect(service.loggedIn()).toBe(true);
    expect(stockage.token()).toBe('restaure');
  });

  it('démarre déconnecté, sans erreur, quand il n’y a pas de session à restaurer', async () => {
    run.mockReturnValue(throwError(() => new ApiError('INVALID_SESSION', 'expirée')));

    await expect(service.restaurer()).resolves.toBeUndefined();

    expect(service.loggedIn()).toBe(false);
  });

  it('partage un seul renouvellement entre des appels simultanés', () => {
    const response = new Subject<unknown>();
    run.mockReturnValue(response as Observable<unknown>);

    service.refresh().subscribe();
    service.refresh().subscribe();
    response.next({ refreshSession: session() });
    response.complete();

    expect(run).toHaveBeenCalledTimes(1);
  });

  it('autorise un nouveau renouvellement une fois le premier terminé', () => {
    run.mockReturnValue(of({ refreshSession: session() }));

    service.refresh().subscribe();
    service.refresh().subscribe();

    expect(run).toHaveBeenCalledTimes(2);
  });

  it('efface la session quand le renouvellement échoue', () => {
    run.mockReturnValueOnce(of({ login: session() }));
    service.login('awa@ecole.sn', 'secret').subscribe();
    run.mockReturnValueOnce(throwError(() => new ApiError('INVALID_SESSION', 'expirée')));

    service.refresh().subscribe({ error: () => undefined });

    expect(service.loggedIn()).toBe(false);
    expect(stockage.token()).toBeNull();
  });

  it('se déconnecte localement même si l’API est injoignable', () => {
    run.mockReturnValueOnce(of({ login: session() }));
    service.login('awa@ecole.sn', 'secret').subscribe();
    run.mockReturnValueOnce(throwError(() => new ApiError('RESEAU', 'hors ligne')));

    service.logout().subscribe();

    expect(service.loggedIn()).toBe(false);
    expect(stockage.token()).toBeNull();
  });

  it('change le mot de passe et conserve la nouvelle session', () => {
    run.mockReturnValue(
      of({
        changeMyPassword: {
          ...session('apres'),
          user: { ...user, mustChangePassword: false },
        },
      }),
    );

    service.changeMyPassword('ancien', 'nouveau-solide').subscribe();

    expect(run.mock.calls[0][1]).toEqual({ oldPassword: 'ancien', newPassword: 'nouveau-solide' });
    expect(stockage.token()).toBe('apres');
  });

  it('envoie les demandes de mot de passe oublié comme opérations publiques', () => {
    run.mockReturnValue(of({}));

    service.requestReset('awa@ecole.sn').subscribe();
    service.reset('jeton', 'nouveau-solide').subscribe();

    expect(run.mock.calls[0][2]).toEqual({ publique: true });
    expect(run.mock.calls[1][1]).toEqual({ token: 'jeton', newPassword: 'nouveau-solide' });
    expect(run.mock.calls[1][2]).toEqual({ publique: true });
  });
});
