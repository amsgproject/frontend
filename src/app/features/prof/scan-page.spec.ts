import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { CameraError, QrCamera } from './qr-camera';
import { ScanPage } from './scan-page';
import { ClockInResult, ScanService } from './scan.service';

describe('ScanPage', () => {
  let onCode: (text: string) => void;
  const camera = {
    start: vi.fn(),
    stop: vi.fn(),
    readPhoto: vi.fn(),
  };

  const show = async (
    check: (c: string) => Observable<ClockInResult> = () => of(),
    { tap = true } = {},
  ) => {
    camera.start.mockImplementation((_video: HTMLVideoElement, callback: (t: string) => void) => {
      onCode = callback;
      return Promise.resolve();
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: QrCamera, useValue: camera },
        { provide: ScanService, useValue: { clockIn: check } },
      ],
    });
    const fixture = TestBed.createComponent(ScanPage);
    fixture.detectChanges();
    if (tap) await tapScan(fixture);
    return fixture;
  };

  const tapScan = async (fixture: ComponentFixture<ScanPage>) => {
    const button = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.trim() === 'Scanner') as HTMLButtonElement;
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const text = (fixture: Awaited<ReturnType<typeof show>>) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => vi.resetAllMocks());

  it("n'allume pas la caméra avant que le professeur touche Scanner", async () => {
    const fixture = await show(undefined, { tap: false });

    expect(camera.start).not.toHaveBeenCalled();
    expect(text(fixture)).toContain('Prêt à scanner');
  });

  it('démarre la caméra au toucher du bouton et invite à viser le QR de la borne', async () => {
    const fixture = await show();

    expect(camera.start).toHaveBeenCalledTimes(1);
    expect(text(fixture)).toContain('Scanner la borne');
    expect(text(fixture)).toContain('Visez le QR code');
  });

  it('enregistre le pointage et affiche la confirmation du serveur', async () => {
    const check = vi
      .fn()
      .mockReturnValue(of({ accepted: true, rejectionCode: null, message: 'Arrivée enregistrée.' }));
    const fixture = await show(check);

    onCode('TT1.b1.5.signature');
    fixture.detectChanges();

    expect(check).toHaveBeenCalledWith('TT1.b1.5.signature');
    expect(camera.stop).toHaveBeenCalled();
    expect(text(fixture)).toContain('Pointage enregistré');
    expect(text(fixture)).toContain('Arrivée enregistrée.');
    expect(text(fixture)).not.toContain("Le pointage n'est pas encore activé");
  });

  it('affiche le motif du refus sans annoncer un pointage enregistré', async () => {
    const check = vi.fn().mockReturnValue(of({
      accepted: false,
      rejectionCode: 'POINTAGE_AUCUNE_SEANCE',
      message: 'Aucune séance affectée ne correspond au créneau actuel.',
    }));
    const fixture = await show(check);

    onCode('TT1.b1.5.sig');
    fixture.detectChanges();

    expect(text(fixture)).toContain('Pointage refusé');
    expect(text(fixture)).toContain('Aucune séance affectée');
    expect(text(fixture)).not.toContain('Pointage enregistré');
    expect(text(fixture)).not.toContain('a peut-être été enregistré');
  });

  it("ignore un QR qui n'est pas celui d'une borne, sans appeler le serveur", async () => {
    const check = vi.fn();
    const fixture = await show(check);

    onCode('https://exemple.sn');
    fixture.detectChanges();

    expect(check).not.toHaveBeenCalled();
    expect(text(fixture)).toContain("n'est pas celui d'une borne");
    expect(camera.stop).not.toHaveBeenCalled();
  });

  it('ne vérifie qu’une fois un QR lu plusieurs fois de suite', async () => {
    const check = vi.fn().mockReturnValue(of({ accepted: true, rejectionCode: null, message: 'OK' }));
    const fixture = await show(check);

    onCode('TT1.b1.5.sig');
    onCode('TT1.b1.5.sig');
    fixture.detectChanges();

    expect(check).toHaveBeenCalledTimes(1);
  });

  it('affiche le refus du serveur et permet de réessayer', async () => {
    const check = vi
      .fn()
      .mockReturnValue(
        throwError(() => new ApiError('TERMINAL_QR_INVALID', 'QR de borne invalide ou expiré')),
      );
    const fixture = await show(check);

    onCode('TT1.b1.5.sig');
    fixture.detectChanges();

    expect(text(fixture)).toContain('Pointage non confirmé');
    expect(text(fixture)).toContain('QR de borne invalide ou expiré');
    expect(text(fixture)).toContain('a peut-être été enregistré');

    const retry = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Réessayer')) as HTMLButtonElement;
    retry.click();
    await fixture.whenStable();

    expect(camera.start).toHaveBeenCalledTimes(2);
  });

  it("explique un refus d'accès à la caméra et propose une photo", async () => {
    camera.start.mockRejectedValue(new CameraError('DENIED'));
    TestBed.configureTestingModule({
      providers: [
        { provide: QrCamera, useValue: camera },
        { provide: ScanService, useValue: { clockIn: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(ScanPage);
    fixture.detectChanges();
    await tapScan(fixture);

    expect(text(fixture)).toContain('Caméra indisponible');
    expect(text(fixture)).toContain("L'accès à la caméra est refusé");
    expect(text(fixture)).toContain('Envoyer une photo du QR code');
  });

  it("annonce une lecture impossible, pas une caméra en panne, quand la photo n'est pas un QR de borne", async () => {
    camera.start.mockRejectedValue(new CameraError('UNAVAILABLE'));
    camera.readPhoto.mockResolvedValue('https://exemple.sn');
    TestBed.configureTestingModule({
      providers: [
        { provide: QrCamera, useValue: camera },
        { provide: ScanService, useValue: { clockIn: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(ScanPage);
    fixture.detectChanges();
    await tapScan(fixture);

    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type=file]',
    ) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'qr.png')] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text(fixture)).toContain('Lecture impossible');
    expect(text(fixture)).toContain("n'est pas celui d'une borne");
    expect(text(fixture)).not.toContain('Caméra indisponible');
  });

  it('enregistre aussi le pointage depuis une photo de QR valide', async () => {
    camera.start.mockRejectedValue(new CameraError('UNAVAILABLE'));
    camera.readPhoto.mockResolvedValue('TT1.b1.5.sig');
    const clockIn = vi.fn().mockReturnValue(of({
      accepted: true,
      rejectionCode: null,
      message: 'Arrivée enregistrée.',
    }));
    TestBed.configureTestingModule({
      providers: [
        { provide: QrCamera, useValue: camera },
        { provide: ScanService, useValue: { clockIn } },
      ],
    });
    const fixture = TestBed.createComponent(ScanPage);
    fixture.detectChanges();
    await tapScan(fixture);

    const input = (fixture.nativeElement as HTMLElement).querySelector(
      'input[type=file]',
    ) as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'qr.png')] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(clockIn).toHaveBeenCalledOnce();
    expect(clockIn).toHaveBeenCalledWith('TT1.b1.5.sig');
    expect(text(fixture)).toContain('Pointage enregistré');
  });

  it('coupe la caméra quand on quitte la page', async () => {
    const fixture = await show();

    fixture.destroy();

    expect(camera.stop).toHaveBeenCalled();
  });
});
