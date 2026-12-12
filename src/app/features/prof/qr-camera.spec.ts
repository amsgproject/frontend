import { TestBed } from '@angular/core/testing';
import { CameraError, QrCamera } from './qr-camera';

describe('QrCamera', () => {
  const setMediaDevices = (value: unknown) =>
    Object.defineProperty(navigator, 'mediaDevices', { value, configurable: true });
  const video = () => document.createElement('video');

  afterEach(() => setMediaDevices(undefined));

  it('signale une caméra absente', async () => {
    setMediaDevices(undefined);

    await expect(TestBed.inject(QrCamera).start(video(), () => undefined)).rejects.toMatchObject({
      reason: 'UNAVAILABLE',
    });
  });

  it("distingue un refus de l'utilisateur d'une caméra indisponible", async () => {
    const camera = TestBed.inject(QrCamera);

    setMediaDevices({
      getUserMedia: () => Promise.reject(new DOMException('refus', 'NotAllowedError')),
    });
    await expect(camera.start(video(), () => undefined)).rejects.toEqual(new CameraError('DENIED'));

    setMediaDevices({
      getUserMedia: () => Promise.reject(new DOMException('rien', 'NotFoundError')),
    });
    await expect(camera.start(video(), () => undefined)).rejects.toEqual(
      new CameraError('UNAVAILABLE'),
    );
  });

  it('demande la caméra arrière sans micro', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(new DOMException('x', 'NotFoundError'));
    setMediaDevices({ getUserMedia });

    await TestBed.inject(QrCamera)
      .start(video(), () => undefined)
      .catch(() => undefined);

    expect(getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
  });

  it("peut s'arrêter sans avoir démarré", () => {
    expect(() => TestBed.inject(QrCamera).stop()).not.toThrow();
  });
});
