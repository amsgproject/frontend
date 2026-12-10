import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { DetailUtilisateurPage } from './detail-utilisateur-page';
import { DetailUtilisateur } from './utilisateurs.model';
import { UtilisateursService } from './utilisateurs.service';

const professeur: DetailUtilisateur = {
  id: 'u1',
  email: 'awa@ecole.sn',
  prenom: 'Awa',
  nom: 'Ndiaye',
  role: 'PROFESSEUR',
  actif: true,
  doitChangerMotDePasse: true,
  creeLe: '2026-12-10T08:00:00.000Z',
  modifieLe: '2026-12-10T09:30:00.000Z',
  professeur: { telephone: '770001122' },
};

describe('DetailUtilisateurPage', () => {
  const creer = (trouver: () => Observable<DetailUtilisateur>, role = 'PROFESSEUR') => {
    return montrer(trouver, role).texte;
  };

  const montrer = (trouver: () => Observable<DetailUtilisateur>, role = 'PROFESSEUR') => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: UtilisateursService, useValue: { trouver } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { role }, paramMap: new Map([['id', 'u1']]) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(DetailUtilisateurPage);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    return { fixture, racine, texte: racine.textContent ?? '' };
  };

  it("affiche la fiche d'un professeur avec ses sections liées", () => {
    const texte = creer(() => of(professeur));

    expect(texte).toContain('Awa Ndiaye');
    expect(texte).toContain('770001122');
    expect(texte).toContain('10/12/2026 09:30');
    expect(texte).toContain('Cours');
    expect(texte).toContain('Pointages');
    expect(texte).toContain('Facturation');
  });

  it('change de contenu quand on choisit un onglet', () => {
    const { fixture, racine } = montrer(() => of(professeur));
    const onglet = (nom: string) =>
      Array.from(racine.querySelectorAll<HTMLElement>('[role="tab"]')).find((o) =>
        o.textContent?.includes(nom),
      );

    expect(racine.querySelector('[role="tabpanel"]')?.textContent).toContain('770001122');

    onglet('Facturation')?.click();
    fixture.detectChanges();

    const panneau = racine.querySelector('[role="tabpanel"]')?.textContent ?? '';
    expect(panneau).not.toContain('770001122');
    expect(panneau).toContain('relevés mensuels');
    expect(onglet('Facturation')?.getAttribute('aria-selected')).toBe('true');
  });

  it('permet de naviguer entre onglets avec les flèches', () => {
    const { fixture, racine } = montrer(() => of(professeur));
    const premier = racine.querySelector<HTMLElement>('[role="tab"]');

    premier?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();

    expect(racine.querySelector('[role="tabpanel"]')?.textContent).toContain('cours enseignés');
  });

  it("n'affiche ni téléphone ni sections liées pour un gestionnaire", () => {
    const texte = creer(
      () => of({ ...professeur, role: 'GESTIONNAIRE', professeur: null }),
      'GESTIONNAIRE',
    );

    expect(texte).toContain('Awa Ndiaye');
    expect(texte).not.toContain('Téléphone');
    expect(texte).not.toContain('Facturation');
    expect(texte).not.toContain('Pointages');
  });

  it("affiche l'erreur quand la fiche ne se charge pas", () => {
    const texte = creer(() =>
      throwError(() => new ErreurApi('UTILISATEUR_INTROUVABLE', 'Utilisateur introuvable')),
    );

    expect(texte).toContain('Utilisateur introuvable');
  });
});
