import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UtilisateurConnecte } from '../../core/auth/auth.model';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { Coque } from './coque';

const utilisateur = (permissions: object[], surcharge: Partial<UtilisateurConnecte> = {}) =>
  ({
    id: 'u1',
    email: 'awa@ecole.sn',
    prenom: 'Awa',
    nom: 'Diop',
    role: 'ADMIN',
    doitChangerMotDePasse: false,
    permissions: JSON.stringify(permissions),
    ...surcharge,
  }) as UtilisateurConnecte;

describe('Coque', () => {
  const afficher = (courant: UtilisateurConnecte) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ServiceAuthentification,
          useValue: {
            utilisateur: signal(courant),
            connecte: () => true,
            deconnexion: () => ({ subscribe: () => undefined }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(Coque);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  };

  it("affiche l'utilisateur connecté et tout le menu à un administrateur", () => {
    const texte = afficher(utilisateur([{ action: 'manage', subject: 'all' }]));

    expect(texte).toContain('Awa Diop');
    expect(texte).toContain('awa@ecole.sn');
    for (const entree of [
      'Tableau de bord',
      'Professeurs',
      'Bornes',
      'Gestionnaires',
      'Facturation',
    ]) {
      expect(texte).toContain(entree);
    }
  });

  it('montre les professeurs en lecture seule à un gestionnaire', () => {
    const texte = afficher(
      utilisateur([{ action: 'read', subject: ['Professeur', 'Cours'] }], {
        role: 'GESTIONNAIRE',
      }),
    );

    expect(texte).toContain('Professeurs');
    expect(texte).not.toContain('Gestionnaires');
    expect(texte).not.toContain('Bornes');
  });

  it("masque les entrées qu'un professeur n'a pas le droit de voir", () => {
    const texte = afficher(
      utilisateur([{ action: 'read', subject: ['Seance', 'Pointage', 'Facture'] }], {
        role: 'PROFESSEUR',
      }),
    );

    expect(texte).toContain('Pointages');
    expect(texte).toContain('Facturation');
    expect(texte).not.toContain('Professeurs');
    expect(texte).not.toContain('Bornes');
    expect(texte).not.toContain('Gestionnaires');
    expect(texte).not.toContain('Paramétrage');
  });
});
