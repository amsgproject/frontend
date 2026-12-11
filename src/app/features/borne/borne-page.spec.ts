import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { AppareilBorneService } from './appareil-borne.service';
import { QrBorne } from './borne.model';
import { BornePage } from './borne-page';
import { GenerateurQr } from './generateur-qr';

const qr = (contenu: string, expireDansMs = 10_000): QrBorne => ({
  contenu,
  expireDansMs,
  rotationSecondes: 30,
  nomBorne: 'Entrée principale',
  emplacementBorne: 'Hall',
});
const sessionInvalide = () =>
  throwError(() => new ErreurApi('SESSION_BORNE_INVALIDE', 'Session de la borne expirée'));
const reseau = () => throwError(() => new ErreurApi('RESEAU', 'Impossible de joindre le serveur'));

describe('BornePage', () => {
  let lireQr: ReturnType<typeof vi.fn<() => Observable<QrBorne>>>;
  let appairer: ReturnType<typeof vi.fn>;

  const monter = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: AppareilBorneService, useValue: { lireQr, appairer } },
        {
          provide: GenerateurQr,
          useValue: { genererImage: (c: string) => Promise.resolve(`data:image/png;base64,${c}`) },
        },
      ],
    });
    const fixture = TestBed.createComponent(BornePage);
    fixture.detectChanges();
    return fixture;
  };
  const vider = async (fixture: ReturnType<typeof monter>) => {
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  };
  const avancer = async (fixture: ReturnType<typeof monter>, ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
  };
  const racine = (fixture: ReturnType<typeof monter>) => fixture.nativeElement as HTMLElement;
  const image = (fixture: ReturnType<typeof monter>) =>
    racine(fixture).querySelector('img')?.getAttribute('src');

  beforeEach(() => {
    vi.useFakeTimers();
    lireQr = vi.fn();
    appairer = vi.fn();
  });
  afterEach(() => vi.useRealTimers());

  it("affiche le QR, le nom et l'emplacement quand la borne a déjà une session", async () => {
    lireQr.mockReturnValue(of(qr('A')));
    const fixture = monter();
    await vider(fixture);

    expect(image(fixture)).toBe('data:image/png;base64,A');
    expect(racine(fixture).textContent).toContain('Entrée principale');
    expect(racine(fixture).textContent).toContain('Hall');
    expect(racine(fixture).textContent).toContain('toutes les 30 secondes');
    expect(racine(fixture).querySelector('input')).toBeNull();
  });

  it('demande la saisie du code sans session', async () => {
    lireQr.mockReturnValue(sessionInvalide());
    const fixture = monter();
    await vider(fixture);

    expect(racine(fixture).querySelector('input#code')).not.toBeNull();
    expect(racine(fixture).querySelector('img')).toBeNull();
    expect(racine(fixture).textContent).not.toContain("n'est plus autorisée");
  });

  it('renouvelle le QR à la rotation annoncée par le serveur', async () => {
    lireQr.mockReturnValueOnce(of(qr('A', 10_000))).mockReturnValueOnce(of(qr('B', 30_000)));
    const fixture = monter();
    await vider(fixture);
    expect(image(fixture)).toBe('data:image/png;base64,A');

    await avancer(fixture, 9_000);
    expect(lireQr).toHaveBeenCalledTimes(1);

    await avancer(fixture, 1_300);
    expect(lireQr).toHaveBeenCalledTimes(2);
    expect(image(fixture)).toBe('data:image/png;base64,B');
  });

  it('revient à la saisie du code avec un message quand la borne est révoquée', async () => {
    lireQr.mockReturnValueOnce(of(qr('A', 5_000))).mockReturnValueOnce(sessionInvalide());
    const fixture = monter();
    await vider(fixture);

    await avancer(fixture, 6_000);

    expect(racine(fixture).querySelector('img')).toBeNull();
    expect(racine(fixture).querySelector('input#code')).not.toBeNull();
    expect(racine(fixture).textContent).toContain("n'est plus autorisée");
  });

  it('garde le QR pendant une coupure réseau brève puis le masque une fois expiré', async () => {
    lireQr.mockReturnValueOnce(of(qr('A', 5_000))).mockReturnValue(reseau());
    const fixture = monter();
    await vider(fixture);

    await avancer(fixture, 5_300);
    expect(racine(fixture).textContent).toContain('Connexion perdue');
    expect(racine(fixture).querySelector('img')).toBeNull();
  });

  it('réessaie après une coupure réseau et reprend le QR', async () => {
    lireQr
      .mockReturnValueOnce(of(qr('A', 5_000)))
      .mockReturnValueOnce(reseau())
      .mockReturnValue(of(qr('C')));
    const fixture = monter();
    await vider(fixture);

    await avancer(fixture, 5_300);
    await avancer(fixture, 5_000);

    expect(image(fixture)).toBe('data:image/png;base64,C');
  });

  it("refuse un code mal formé sans appeler l'API", async () => {
    lireQr.mockReturnValue(sessionInvalide());
    const fixture = monter();
    await vider(fixture);

    const champ = racine(fixture).querySelector<HTMLInputElement>('input#code')!;
    champ.value = 'abc';
    champ.dispatchEvent(new Event('input'));
    racine(fixture).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(appairer).not.toHaveBeenCalled();
    expect(racine(fixture).textContent).toContain('8 lettres ou chiffres');
  });

  it('appaire avec le code saisi puis affiche le QR', async () => {
    lireQr.mockReturnValueOnce(sessionInvalide()).mockReturnValue(of(qr('A')));
    appairer.mockReturnValue(
      of({ sessionExpireLe: '2026-12-12T08:00:00Z', borne: { nom: 'x', emplacement: null } }),
    );
    const fixture = monter();
    await vider(fixture);

    const champ = racine(fixture).querySelector<HTMLInputElement>('input#code')!;
    champ.value = 'Abcd2345';
    champ.dispatchEvent(new Event('input'));
    racine(fixture).querySelector('form')!.dispatchEvent(new Event('submit'));
    await vider(fixture);

    expect(appairer).toHaveBeenCalledWith('Abcd2345');
    expect(image(fixture)).toBe('data:image/png;base64,A');
  });

  it("affiche l'erreur de l'API quand le code est refusé", async () => {
    lireQr.mockReturnValue(sessionInvalide());
    appairer.mockReturnValue(
      throwError(
        () => new ErreurApi('CODE_APPAIRAGE_INVALIDE', "Code d'appairage invalide ou déjà utilisé"),
      ),
    );
    const fixture = monter();
    await vider(fixture);

    const champ = racine(fixture).querySelector<HTMLInputElement>('input#code')!;
    champ.value = 'Abcd2345';
    champ.dispatchEvent(new Event('input'));
    racine(fixture).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(racine(fixture).textContent).toContain("Code d'appairage invalide ou déjà utilisé");
  });

  it('arrête ses minuteries quand la page est détruite', async () => {
    lireQr.mockReturnValue(of(qr('A', 5_000)));
    const fixture = monter();
    await vider(fixture);

    fixture.destroy();
    await vi.advanceTimersByTimeAsync(20_000);

    expect(lireQr).toHaveBeenCalledTimes(1);
  });
});
