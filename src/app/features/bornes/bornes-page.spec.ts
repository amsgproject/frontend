import { TestBed } from '@angular/core/testing';
import { Observable, map, of, throwError } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { Borne } from './bornes.model';
import { BornesPage } from './bornes-page';
import { BornesService } from './bornes.service';

const borne = (surcharge: Partial<Borne> = {}): Borne => ({
  id: 'b1',
  nom: 'Entrée principale',
  emplacement: 'Hall',
  statut: 'ACTIVE',
  enLigne: true,
  codeAppairage: null,
  derniereActiviteLe: '2026-12-10T08:00:00.000Z',
  creeLe: '2026-12-09T08:00:00.000Z',
  ...surcharge,
});

describe('BornesPage', () => {
  const creerPage = (lister: () => Observable<Borne[]>, extra: object = {}) => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: BornesService,
          useValue: {
            lister: () => lister().pipe(map((elements) => ({ elements, total: elements.length }))),
            ...extra,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(BornesPage);
    fixture.detectChanges();
    return fixture;
  };

  const texte = (fixture: ReturnType<typeof creerPage>) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('affiche les bornes avec leur état', () => {
    const fixture = creerPage(() =>
      of([
        borne(),
        borne({ id: 'b2', nom: 'Accueil', enLigne: false }),
        borne({ id: 'b3', nom: 'Ancienne', statut: 'REVOQUEE', enLigne: false }),
        borne({ id: 'b4', nom: 'Nouvelle', statut: 'EN_ATTENTE', derniereActiviteLe: null }),
      ]),
    );

    expect(texte(fixture)).toContain('En ligne');
    expect(texte(fixture)).toContain('Hors ligne');
    expect(texte(fixture)).toContain('Révoquée');
    expect(texte(fixture)).toContain("En attente d'appairage");
    expect(texte(fixture)).toContain('Jamais utilisée');
  });

  it("n'affiche pas les actions de révocation pour une borne déjà révoquée", () => {
    const fixture = creerPage(() => of([borne({ statut: 'REVOQUEE', enLigne: false })]));

    const libelles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).map((b) => b.getAttribute('aria-label') ?? '');

    expect(libelles.some((l) => l.startsWith('Révoquer'))).toBe(false);
    expect(libelles.some((l) => l.startsWith('Supprimer'))).toBe(true);
  });

  it("affiche l'état vide quand aucune borne n'existe", () => {
    const fixture = creerPage(() => of([]));

    expect(texte(fixture)).toContain('Aucune borne pour le moment');
  });

  it("affiche l'erreur de l'API", () => {
    const fixture = creerPage(() =>
      throwError(() => new ErreurApi('RESEAU', 'Serveur injoignable')),
    );

    expect(texte(fixture)).toContain('Serveur injoignable');
  });

  it('crée la borne, ferme la fenêtre et recharge la liste sans modal de code', () => {
    const creer = vi.fn().mockReturnValue(of({ borne: borne(), codeAppairage: 'AB12CD34' }));
    const lister = vi.fn().mockReturnValue(of([]));
    const fixture = creerPage(lister, { creer });
    const page = fixture.componentInstance as unknown as {
      ouvrir: (d: unknown) => void;
      formulaire: { setValue: (v: object) => void };
      creer: () => void;
    };

    page.ouvrir({ type: 'creation' });
    page.formulaire.setValue({ nom: 'Entrée', emplacement: '' });
    page.creer();
    fixture.detectChanges();

    expect(creer).toHaveBeenCalledWith({ nom: 'Entrée' });
    expect(lister).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('app-modale')).toBeNull();
    expect(texte(fixture)).not.toContain('AB12CD34');
  });

  it('refuse un nom trop court sans appeler le serveur', () => {
    const creer = vi.fn();
    const fixture = creerPage(() => of([]), { creer });
    const page = fixture.componentInstance as unknown as {
      ouvrir: (d: unknown) => void;
      formulaire: { setValue: (v: object) => void };
      creer: () => void;
    };

    page.ouvrir({ type: 'creation' });
    page.formulaire.setValue({ nom: 'A', emplacement: '' });
    page.creer();

    expect(creer).not.toHaveBeenCalled();
  });

  it('affiche une colonne Code : masqué par défaut, visible à la demande', () => {
    const fixture = creerPage(() =>
      of([
        borne({
          statut: 'EN_ATTENTE',
          enLigne: false,
          codeAppairage: 'ZX81KLMN',
        }),
        borne({ id: 'b2', nom: 'Ancienne', statut: 'EN_ATTENTE', enLigne: false }),
      ]),
    );
    const racine = fixture.nativeElement as HTMLElement;

    expect(texte(fixture)).toContain('Code');
    expect(texte(fixture)).toContain('••••••••');
    expect(texte(fixture)).not.toContain('ZX81KLMN');
    expect(texte(fixture)).toContain('Code indisponible');

    racine
      .querySelector<HTMLElement>('button[aria-label="Afficher le code de Entrée principale"]')
      ?.click();
    fixture.detectChanges();

    expect(texte(fixture)).toContain('ZX81KLMN');
  });

  it('pagine : affiche la page demandée et le total', () => {
    const lister = vi.fn((page: number) =>
      of({ elements: [borne({ id: `b${page}`, nom: `Borne page ${page}` })], total: 45 }),
    );
    TestBed.configureTestingModule({
      providers: [{ provide: BornesService, useValue: { lister } }],
    });
    const fixture = TestBed.createComponent(BornesPage);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;

    expect(racine.textContent).toContain('45');
    expect(racine.textContent).toContain('Page 1 sur 3');
    expect(lister).toHaveBeenLastCalledWith(1, 20);

    Array.from(racine.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('Suivant'))!
      .click();
    fixture.detectChanges();

    expect(lister).toHaveBeenLastCalledWith(2, 20);
    expect(racine.textContent).toContain('Page 2 sur 3');
  });
});
