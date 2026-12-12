import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { LoggedInUser } from './auth.model';
import {
  authenticatedGuard,
  loggedInGuard,
  guestGuard,
  permissionGuard,
  teacherAreaGuard,
} from './gardes';
import { AuthenticationService } from './service-authentification';

const account = (override: Partial<LoggedInUser> = {}) =>
  ({
    id: 'u1',
    mustChangePassword: false,
    permissions: JSON.stringify([{ action: 'read', subject: 'Course' }]),
    ...override,
  }) as LoggedInUser;

describe('gardes', () => {
  const configurer = (current: LoggedInUser | null) => {
    const user = signal(current);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthenticationService,
          useValue: { user, loggedIn: () => user() !== null },
        },
      ],
    });
  };

  const run = (guard: CanActivateFn, url = '/cours') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  const url = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);

  it('gardeAuthentifie renvoie un visiteur vers la connexion en gardant la page demandée', () => {
    configurer(null);

    expect(url(run(authenticatedGuard, '/cours'))).toBe('/connexion?retour=%2Fcours');
  });

  it('gardeAuthentifie laisse passer un connecté', () => {
    configurer(account());

    expect(run(authenticatedGuard)).toBe(true);
  });

  it('gardeAuthentifie impose le changement du mot de passe temporaire', () => {
    configurer(account({ mustChangePassword: true }));

    expect(url(run(authenticatedGuard))).toBe('/changer-mot-de-passe');
  });

  it('gardeConnecte accepte un mot de passe temporaire mais pas un visiteur', () => {
    configurer(account({ mustChangePassword: true }));
    expect(run(loggedInGuard)).toBe(true);

    TestBed.resetTestingModule();
    configurer(null);
    expect(url(run(loggedInGuard))).toBe('/connexion');
  });

  it('gardeInvite laisse passer un visiteur et renvoie un connecté vers l’application', () => {
    configurer(null);
    expect(run(guestGuard)).toBe(true);

    TestBed.resetTestingModule();
    configurer(account());
    expect(url(run(guestGuard))).toBe('/dashboard');
  });

  it('gardePermission laisse passer ou renvoie au tableau de bord selon les droits', () => {
    configurer(account());

    expect(run(permissionGuard('read', 'Course'))).toBe(true);
    expect(url(run(permissionGuard('read', 'Terminal')))).toBe('/dashboard');
  });
  describe('teacherAreaGuard', () => {
    it('laisse passer un professeur et un administrateur', () => {
      configurer(account({ role: 'TEACHER' }));
      expect(run(teacherAreaGuard)).toBe(true);

      TestBed.resetTestingModule();
      configurer(account({ role: 'ADMIN' }));
      expect(run(teacherAreaGuard)).toBe(true);
    });

    it('renvoie un gestionnaire vers le tableau de bord', () => {
      configurer(account({ role: 'MANAGER' }));

      expect(url(run(teacherAreaGuard))).toBe('/dashboard');
    });

    it('renvoie un visiteur vers la connexion', () => {
      configurer(null);

      expect(url(run(teacherAreaGuard))).toBe('/connexion');
    });
  });

  it("gardeInvite renvoie un professeur connecté vers l'espace mobile", () => {
    configurer(account({ role: 'TEACHER' }));

    expect(url(run(guestGuard))).toBe('/prof/scanner');
  });
});
