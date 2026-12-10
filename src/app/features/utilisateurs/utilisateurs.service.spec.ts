import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { FiltreUtilisateurs, Utilisateur } from './utilisateurs.model';
import { UtilisateursService } from './utilisateurs.service';

const utilisateur: Utilisateur = {
  id: 'u1',
  email: 'awa@ecole.sn',
  prenom: 'Awa',
  nom: 'Ndiaye',
  role: 'PROFESSEUR',
  actif: true,
  doitChangerMotDePasse: true,
  creeLe: '2026-12-10T08:00:00.000Z',
};

const filtreVide: FiltreUtilisateurs = {
  recherche: '',
  role: '',
  actif: '',
  page: 1,
  taillePage: 20,
};

describe('UtilisateursService', () => {
  let service: UtilisateursService;
  let executer: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    executer = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ClientGraphql, useValue: { executer } }],
    });
    service = TestBed.inject(UtilisateursService);
  });

  it("n'envoie que les filtres renseignés", () => {
    executer.mockReturnValue(of({ utilisateurs: { elements: [], total: 0 } }));

    service.lister(filtreVide).subscribe();

    expect(executer.mock.calls[0][1]).toEqual({ filtre: { page: 1, taillePage: 20 } });
  });

  it('convertit les filtres de la liste en variables GraphQL', () => {
    executer.mockReturnValue(of({ utilisateurs: { elements: [], total: 0 } }));

    service
      .lister({ ...filtreVide, recherche: '  awa ', role: 'PROFESSEUR', actif: 'false', page: 2 })
      .subscribe();

    expect(executer.mock.calls[0][1]).toEqual({
      filtre: { page: 2, taillePage: 20, recherche: 'awa', role: 'PROFESSEUR', actif: false },
    });
  });

  it('renvoie la page reçue', () => {
    executer.mockReturnValue(of({ utilisateurs: { elements: [utilisateur], total: 1 } }));
    let page: unknown;

    service.lister(filtreVide).subscribe((p) => (page = p));

    expect(page).toEqual({ elements: [utilisateur], total: 1 });
  });

  it('indique si le courriel a été envoyé à la création', () => {
    executer.mockReturnValue(of({ creerUtilisateur: { utilisateur, courrielEnvoye: true } }));
    let envoye: boolean | undefined;

    service
      .creer({ email: 'awa@ecole.sn', prenom: 'Awa', nom: 'Ndiaye', role: 'PROFESSEUR' })
      .subscribe((r) => (envoye = r.courrielEnvoye));

    expect(envoye).toBe(true);
  });

  it("n'envoie la fiche professeur que si elle est renseignée", () => {
    executer.mockReturnValue(of({ modifierUtilisateur: utilisateur }));
    const base = {
      email: 'awa@ecole.sn',
      prenom: 'Awa',
      nom: 'Ndiaye',
      role: 'PROFESSEUR',
    } as const;

    service.modifier('u1', base).subscribe();
    service.modifier('u1', { ...base, professeur: { telephone: '770001122' } }).subscribe();

    expect(executer.mock.calls[0][1]).toEqual({ id: 'u1', entree: base });
    expect(executer.mock.calls[1][1]).toEqual({
      id: 'u1',
      entree: { ...base, professeur: { telephone: '770001122' } },
    });
  });

  it("envoie l'état d'activation voulu", () => {
    executer.mockReturnValue(
      of({ changerActivationUtilisateur: { ...utilisateur, actif: false } }),
    );

    service.changerActivation('u1', false).subscribe();

    expect(executer.mock.calls[0][1]).toEqual({ id: 'u1', actif: false });
  });
});
