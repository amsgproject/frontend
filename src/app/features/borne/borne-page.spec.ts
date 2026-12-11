import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { TerminalDeviceService } from './appareil-borne.service';
import { TerminalQr } from './borne.model';
import { TerminalPage } from './borne-page';
import { GenerateurQr } from './generateur-qr';

const qr = (content: string, expiresInMs = 10_000): TerminalQr => ({
  content,
  expiresInMs,
  rotationSeconds: 30,
  terminalName: 'Entrée principale',
  terminalLocation: 'Hall',
});
const invalidSession = () =>
  throwError(() => new ApiError('TERMINAL_SESSION_INVALID', 'Session de la borne expirée'));
const reseau = () => throwError(() => new ApiError('RESEAU', 'Impossible de joindre le serveur'));

describe('BornePage', () => {
  let readQr: ReturnType<typeof vi.fn<() => Observable<TerminalQr>>>;
  let pair: ReturnType<typeof vi.fn>;

  const monter = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TerminalDeviceService, useValue: { readQr, pair } },
        {
          provide: GenerateurQr,
          useValue: { generateImage: (c: string) => Promise.resolve(`data:image/png;base64,${c}`) },
        },
      ],
    });
    const fixture = TestBed.createComponent(TerminalPage);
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
    readQr = vi.fn();
    pair = vi.fn();
  });
  afterEach(() => vi.useRealTimers());

  it("affiche le QR, le nom et l'emplacement quand la borne a déjà une session", async () => {
    readQr.mockReturnValue(of(qr('A')));
    const fixture = monter();
    await vider(fixture);

    expect(image(fixture)).toBe('data:image/png;base64,A');
    expect(racine(fixture).textContent).toContain('Entrée principale');
    expect(racine(fixture).textContent).toContain('Hall');
    expect(racine(fixture).textContent).toContain('toutes les 30 secondes');
    expect(racine(fixture).querySelector('input')).toBeNull();
  });

  it('demande la saisie du code sans session', async () => {
    readQr.mockReturnValue(invalidSession());
    const fixture = monter();
    await vider(fixture);

    expect(racine(fixture).querySelector('input#code')).not.toBeNull();
    expect(racine(fixture).querySelector('img')).toBeNull();
    expect(racine(fixture).textContent).not.toContain("n'est plus autorisée");
  });

  it('renouvelle le QR à la rotation annoncée par le serveur', async () => {
    readQr.mockReturnValueOnce(of(qr('A', 10_000))).mockReturnValueOnce(of(qr('B', 30_000)));
    const fixture = monter();
    await vider(fixture);
    expect(image(fixture)).toBe('data:image/png;base64,A');

    await avancer(fixture, 9_000);
    expect(readQr).toHaveBeenCalledTimes(1);

    await avancer(fixture, 1_300);
    expect(readQr).toHaveBeenCalledTimes(2);
    expect(image(fixture)).toBe('data:image/png;base64,B');
  });

  it('revient à la saisie du code avec un message quand la borne est révoquée', async () => {
    readQr.mockReturnValueOnce(of(qr('A', 5_000))).mockReturnValueOnce(invalidSession());
    const fixture = monter();
    await vider(fixture);

    await avancer(fixture, 6_000);

    expect(racine(fixture).querySelector('img')).toBeNull();
    expect(racine(fixture).querySelector('input#code')).not.toBeNull();
    expect(racine(fixture).textContent).toContain("n'est plus autorisée");
  });

  it('garde le QR pendant une coupure réseau brève puis le masque une fois expiré', async () => {
    readQr.mockReturnValueOnce(of(qr('A', 5_000))).mockReturnValue(reseau());
    const fixture = monter();
    await vider(fixture);

    await avancer(fixture, 5_300);
    expect(racine(fixture).textContent).toContain('Connexion perdue');
    expect(racine(fixture).querySelector('img')).toBeNull();
  });

  it('réessaie après une coupure réseau et reprend le QR', async () => {
    readQr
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
    readQr.mockReturnValue(invalidSession());
    const fixture = monter();
    await vider(fixture);

    const champ = racine(fixture).querySelector<HTMLInputElement>('input#code')!;
    champ.value = 'abc';
    champ.dispatchEvent(new Event('input'));
    racine(fixture).querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(pair).not.toHaveBeenCalled();
    expect(racine(fixture).textContent).toContain('8 lettres ou chiffres');
  });

  it('appaire avec le code saisi puis affiche le QR', async () => {
    readQr.mockReturnValueOnce(invalidSession()).mockReturnValue(of(qr('A')));
    pair.mockReturnValue(
      of({ sessionExpiresAt: '2026-12-12T08:00:00Z', terminal: { name: 'x', location: null } }),
    );
    const fixture = monter();
    await vider(fixture);

    const champ = racine(fixture).querySelector<HTMLInputElement>('input#code')!;
    champ.value = 'Abcd2345';
    champ.dispatchEvent(new Event('input'));
    racine(fixture).querySelector('form')!.dispatchEvent(new Event('submit'));
    await vider(fixture);

    expect(pair).toHaveBeenCalledWith('Abcd2345');
    expect(image(fixture)).toBe('data:image/png;base64,A');
  });

  it("affiche l'erreur de l'API quand le code est refusé", async () => {
    readQr.mockReturnValue(invalidSession());
    pair.mockReturnValue(
      throwError(
        () => new ApiError('PAIRING_CODE_INVALID', "Code d'appairage invalide ou déjà utilisé"),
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
    readQr.mockReturnValue(of(qr('A', 5_000)));
    const fixture = monter();
    await vider(fixture);

    fixture.destroy();
    await vi.advanceTimersByTimeAsync(20_000);

    expect(readQr).toHaveBeenCalledTimes(1);
  });
});
