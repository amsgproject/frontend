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
import { UtilisateurConnecte } from './auth.model';
import { gardeAuthentifie, gardeConnecte, gardeInvite, gardePermission } from './gardes';
import { ServiceAuthentification } from './service-authentification';

const compte = (surcharge: Partial<UtilisateurConnecte> = {}) =>
  ({
    id: 'u1',
    doitChangerMotDePasse: false,
    permissions: JSON.stringify([{ action: 'read', subject: 'Cours' }]),
    ...surcharge,
  }) as UtilisateurConnecte;

describe('gardes', () => {
  const configurer = (courant: UtilisateurConnecte | null) => {
    const utilisateur = signal(courant);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ServiceAuthentification,
          useValue: { utilisateur, connecte: () => utilisateur() !== null },
        },
      ],
    });
  };

  const executer = (garde: CanActivateFn, url = '/cours') =>
    TestBed.runInInjectionContext(() =>
      garde({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  const url = (resultat: unknown) => TestBed.inject(Router).serializeUrl(resultat as UrlTree);

  it('gardeAuthentifie renvoie un visiteur vers la connexion en gardant la page demandée', () => {
    configurer(null);

    expect(url(executer(gardeAuthentifie, '/cours'))).toBe('/connexion?retour=%2Fcours');
  });

  it('gardeAuthentifie laisse passer un connecté', () => {
    configurer(compte());

    expect(executer(gardeAuthentifie)).toBe(true);
  });

  it('gardeAuthentifie impose le changement du mot de passe temporaire', () => {
    configurer(compte({ doitChangerMotDePasse: true }));

    expect(url(executer(gardeAuthentifie))).toBe('/changer-mot-de-passe');
  });

  it('gardeConnecte accepte un mot de passe temporaire mais pas un visiteur', () => {
    configurer(compte({ doitChangerMotDePasse: true }));
    expect(executer(gardeConnecte)).toBe(true);

    TestBed.resetTestingModule();
    configurer(null);
    expect(url(executer(gardeConnecte))).toBe('/connexion');
  });

  it('gardeInvite laisse passer un visiteur et renvoie un connecté vers l’application', () => {
    configurer(null);
    expect(executer(gardeInvite)).toBe(true);

    TestBed.resetTestingModule();
    configurer(compte());
    expect(url(executer(gardeInvite))).toBe('/dashboard');
  });

  it('gardePermission laisse passer ou renvoie au tableau de bord selon les droits', () => {
    configurer(compte());

    expect(executer(gardePermission('read', 'Cours'))).toBe(true);
    expect(url(executer(gardePermission('read', 'Borne')))).toBe('/dashboard');
  });
});
