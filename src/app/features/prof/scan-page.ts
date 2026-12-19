import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { CameraError, QrCamera } from './qr-camera';
import { ScanService } from './scan.service';

type ScanState = 'idle' | 'starting' | 'scanning' | 'checking' | 'success' | 'error' | 'blocked';

/** Tous les QR de borne commencent ainsi ; tout autre QR est écarté sans appeler l'API. */
const TERMINAL_QR_PREFIX = 'TT1.';

@Component({
  selector: 'app-scan-page',
  standalone: true,
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scan-page.html',
})
export class ScanPage {
  private readonly camera = inject(QrCamera);
  private readonly service = inject(ScanService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  protected readonly state = signal<ScanState>('idle');
  protected readonly message = signal<string | null>(null);
  protected readonly hint = signal<string | null>(null);
  protected readonly blockedTitle = signal('Caméra indisponible');
  protected readonly errorTitle = signal('Pointage refusé');
  protected readonly uncertain = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => this.camera.stop());
  }

  protected async startCamera(): Promise<void> {
    this.state.set('starting');
    this.message.set(null);
    this.hint.set(null);
    this.uncertain.set(false);
    try {
      await this.camera.start(this.video().nativeElement, (text) => this.onCode(text));
      this.state.set('scanning');
    } catch (e) {
      this.state.set('blocked');
      this.blockedTitle.set('Caméra indisponible');
      this.message.set(
        e instanceof CameraError && e.reason === 'DENIED'
          ? "L'accès à la caméra est refusé. Autorisez-le dans les réglages du navigateur, ou envoyez une photo du QR code."
          : "La caméra n'est pas disponible sur cet appareil. Envoyez une photo du QR code.",
      );
    }
  }

  protected async onPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const text = await this.camera.readPhoto(file).catch(() => null);
    this.blockedTitle.set('Lecture impossible');
    if (text === null) {
      this.message.set(
        "Aucun QR code lisible sur cette photo. Rapprochez-vous de l'écran et réessayez.",
      );
      return;
    }
    if (!text.startsWith(TERMINAL_QR_PREFIX)) {
      this.message.set("Ce QR code n'est pas celui d'une borne de l'école.");
      return;
    }
    this.state.set('scanning');
    this.onCode(text);
  }

  private onCode(text: string): void {
    if (this.state() !== 'scanning') return;
    if (!text.startsWith(TERMINAL_QR_PREFIX)) {
      this.hint.set("Ce QR code n'est pas celui d'une borne de l'école.");
      return;
    }

    this.camera.stop();
    this.state.set('checking');
    this.service
      .clockIn(text)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.message.set(result.message);
          this.errorTitle.set('Pointage refusé');
          this.state.set(result.accepted ? 'success' : 'error');
        },
        error: (e: Error) => {
          this.message.set(e.message);
          this.errorTitle.set('Pointage non confirmé');
          this.uncertain.set(true);
          this.state.set('error');
        },
      });
  }
}
