import { TestBed } from '@angular/core/testing';
import { Observable, map, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { Terminal } from './bornes.model';
import { TerminalsPage } from './bornes-page';
import { TerminalsService } from './bornes.service';

const terminal = (override: Partial<Terminal> = {}): Terminal => ({
  id: 'b1',
  name: 'Entrée principale',
  location: 'Hall',
  status: 'ACTIVE',
  online: true,
  pairingCode: null,
  lastActivityAt: '2026-12-10T08:00:00.000Z',
  createdAt: '2026-12-09T08:00:00.000Z',
  ...override,
});

describe('BornesPage', () => {
  const createPage = (list: () => Observable<Terminal[]>, extra: object = {}) => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: TerminalsService,
          useValue: {
            list: () => list().pipe(map((elements) => ({ elements, total: elements.length }))),
            ...extra,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TerminalsPage);
    fixture.detectChanges();
    return fixture;
  };

  const text = (fixture: ReturnType<typeof createPage>) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('affiche les bornes avec leur état', () => {
    const fixture = createPage(() =>
      of([
        terminal(),
        terminal({ id: 'b2', name: 'Accueil', online: false }),
        terminal({ id: 'b3', name: 'Ancienne', status: 'REVOKED', online: false }),
        terminal({ id: 'b4', name: 'Nouvelle', status: 'PENDING', lastActivityAt: null }),
      ]),
    );

    expect(text(fixture)).toContain('En ligne');
    expect(text(fixture)).toContain('Hors ligne');
    expect(text(fixture)).toContain('Révoquée');
    expect(text(fixture)).toContain("En attente d'appairage");
    expect(text(fixture)).toContain('Jamais utilisée');
  });

  it("n'affiche pas les actions de révocation pour une borne déjà révoquée", () => {
    const fixture = createPage(() => of([terminal({ status: 'REVOKED', online: false })]));

    const libelles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).map((b) => b.getAttribute('aria-label') ?? '');

    expect(libelles.some((l) => l.startsWith('Révoquer'))).toBe(false);
    expect(libelles.some((l) => l.startsWith('Supprimer'))).toBe(true);
  });

  it("affiche l'état vide quand aucune borne n'existe", () => {
    const fixture = createPage(() => of([]));

    expect(text(fixture)).toContain('Aucune borne pour le moment');
  });

  it("affiche l'erreur de l'API", () => {
    const fixture = createPage(() =>
      throwError(() => new ApiError('RESEAU', 'Serveur injoignable')),
    );

    expect(text(fixture)).toContain('Serveur injoignable');
  });

  it('crée la borne, ferme la fenêtre et recharge la liste sans modal de code', () => {
    const create = vi.fn().mockReturnValue(of({ terminal: terminal(), pairingCode: 'AB12CD34' }));
    const list = vi.fn().mockReturnValue(of([]));
    const fixture = createPage(list, { create });
    const page = fixture.componentInstance as unknown as {
      open: (d: unknown) => void;
      formulaire: { setValue: (v: object) => void };
      create: () => void;
    };

    page.open({ type: 'creation' });
    page.formulaire.setValue({ name: 'Entrée', location: '' });
    page.create();
    fixture.detectChanges();

    expect(create).toHaveBeenCalledWith({ name: 'Entrée' });
    expect(list).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('app-modale')).toBeNull();
    expect(text(fixture)).not.toContain('AB12CD34');
  });

  it('refuse un nom trop court sans appeler le serveur', () => {
    const create = vi.fn();
    const fixture = createPage(() => of([]), { create });
    const page = fixture.componentInstance as unknown as {
      open: (d: unknown) => void;
      formulaire: { setValue: (v: object) => void };
      create: () => void;
    };

    page.open({ type: 'creation' });
    page.formulaire.setValue({ name: 'A', location: '' });
    page.create();

    expect(create).not.toHaveBeenCalled();
  });

  it('affiche une colonne Code : masqué par défaut, visible à la demande', () => {
    const fixture = createPage(() =>
      of([
        terminal({
          status: 'PENDING',
          online: false,
          pairingCode: 'ZX81KLMN',
        }),
        terminal({ id: 'b2', name: 'Ancienne', status: 'REVOKED', online: false }),
      ]),
    );
    const racine = fixture.nativeElement as HTMLElement;

    expect(text(fixture)).toContain('Code');
    expect(text(fixture)).toContain('••••••••');
    expect(text(fixture)).not.toContain('ZX81KLMN');
    expect(text(fixture)).not.toContain('Code indisponible');

    racine
      .querySelector<HTMLElement>('button[aria-label="Afficher le code de Entrée principale"]')
      ?.click();
    fixture.detectChanges();

    expect(text(fixture)).toContain('ZX81KLMN');
  });

  it('garde le code consultable une fois la borne connectée', () => {
    const fixture = createPage(() => of([terminal({ pairingCode: 'ZX81KLMN' })]));

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLElement>('button[aria-label="Afficher le code de Entrée principale"]')
      ?.click();
    fixture.detectChanges();

    expect(text(fixture)).toContain('ZX81KLMN');
  });

  it('propose « Déconnecter » seulement pour une borne connectée', () => {
    const fixture = createPage(() =>
      of([terminal(), terminal({ id: 'b2', name: 'Attente', status: 'PENDING', online: false })]),
    );

    const libelles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).map((b) => b.getAttribute('aria-label') ?? '');

    expect(libelles).toContain('Déconnecter Entrée principale');
    expect(libelles).not.toContain('Déconnecter Attente');
  });

  it('déconnecte la borne après confirmation et recharge la liste', () => {
    const disconnect = vi.fn().mockReturnValue(of(terminal({ status: 'PENDING' })));
    const list = vi.fn().mockReturnValue(of([terminal()]));
    const fixture = createPage(list, { disconnect });
    const page = fixture.componentInstance as unknown as {
      open: (d: unknown) => void;
      runAction: () => void;
    };

    page.open({ type: 'confirmation', action: 'disconnect', terminal: terminal() });
    page.runAction();

    expect(disconnect).toHaveBeenCalledWith('b1');
    expect(list).toHaveBeenCalledTimes(2);
  });

  it('pagine : affiche la page demandée et le total', () => {
    const list = vi.fn((page: number) =>
      of({ elements: [terminal({ id: `b${page}`, name: `Borne page ${page}` })], total: 45 }),
    );
    TestBed.configureTestingModule({
      providers: [{ provide: TerminalsService, useValue: { list } }],
    });
    const fixture = TestBed.createComponent(TerminalsPage);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;

    expect(racine.textContent).toContain('45');
    expect(racine.textContent).toContain('Page 1 sur 3');
    expect(list).toHaveBeenLastCalledWith(1, 20);

    Array.from(racine.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('Suivant'))!
      .click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith(2, 20);
    expect(racine.textContent).toContain('Page 2 sur 3');
  });
});
