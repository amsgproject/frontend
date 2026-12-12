import { Injectable } from '@angular/core';
import jsQR from 'jsqr';

export type CameraFailure = 'DENIED' | 'UNAVAILABLE';

export class CameraError extends Error {
  constructor(readonly reason: CameraFailure) {
    super(reason);
  }
}

const MAX_FRAME_WIDTH = 640;
const MAX_PHOTO_WIDTH = 1280;
const SCAN_INTERVAL_MS = 120;
const DENIED_ERRORS = ['NotAllowedError', 'SecurityError', 'PermissionDeniedError'];

/** Caméra arrière du téléphone et lecture des QR codes. Tout reste sur l'appareil : seule la valeur lue part vers l'API. */
@Injectable({ providedIn: 'root' })
export class QrCamera {
  private stream?: MediaStream;
  private frameRequest?: number;
  private video?: HTMLVideoElement;
  private readonly canvas = document.createElement('canvas');

  async start(video: HTMLVideoElement, onCode: (text: string) => void): Promise<void> {
    this.stop();
    if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('UNAVAILABLE');

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : '';
      throw new CameraError(DENIED_ERRORS.includes(name) ? 'DENIED' : 'UNAVAILABLE');
    }

    this.video = video;
    video.srcObject = this.stream;
    await video.play();
    this.watch(video, onCode);
  }

  stop(): void {
    if (this.frameRequest !== undefined) cancelAnimationFrame(this.frameRequest);
    this.frameRequest = undefined;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    if (this.video) this.video.srcObject = null;
  }

  /** Repli quand la caméra est refusée ou absente : lire le QR sur une photo. */
  async readPhoto(file: File): Promise<string | null> {
    const image = await createImageBitmap(file);
    const text = this.decode(image, image.width, image.height, MAX_PHOTO_WIDTH, 'attemptBoth');
    image.close();
    return text;
  }

  private watch(video: HTMLVideoElement, onCode: (text: string) => void): void {
    let lastScan = 0;
    const tick = (now: number) => {
      if (!this.stream) return;
      if (
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        now - lastScan >= SCAN_INTERVAL_MS
      ) {
        lastScan = now;
        const text = this.decode(video, video.videoWidth, video.videoHeight, MAX_FRAME_WIDTH);
        if (text) onCode(text);
      }
      this.frameRequest = requestAnimationFrame(tick);
    };
    this.frameRequest = requestAnimationFrame(tick);
  }

  private decode(
    source: CanvasImageSource,
    width: number,
    height: number,
    maxWidth: number,
    inversion: 'dontInvert' | 'attemptBoth' = 'dontInvert',
  ): string | null {
    if (!width || !height) return null;
    const scale = Math.min(1, maxWidth / width);
    const targetWidth = Math.round(width * scale);
    const targetHeight = Math.round(height * scale);
    this.canvas.width = targetWidth;
    this.canvas.height = targetHeight;
    const context = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(source, 0, 0, targetWidth, targetHeight);
    const pixels = context.getImageData(0, 0, targetWidth, targetHeight);
    return (
      jsQR(pixels.data, targetWidth, targetHeight, { inversionAttempts: inversion })?.data ?? null
    );
  }
}
