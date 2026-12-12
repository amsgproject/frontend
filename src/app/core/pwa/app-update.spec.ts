import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdate } from './app-update';

describe('AppUpdate', () => {
  const updates = new Subject<{ type: string }>();
  const worker = {
    isEnabled: true,
    versionUpdates: updates,
    checkForUpdate: vi.fn().mockResolvedValue(false),
    activateUpdate: vi.fn().mockResolvedValue(true),
  };

  const create = (override: Partial<typeof worker> | null = {}) => {
    TestBed.configureTestingModule({
      providers:
        override === null ? [] : [{ provide: SwUpdate, useValue: { ...worker, ...override } }],
    });
    return TestBed.inject(AppUpdate);
  };

  beforeEach(() => {
    worker.checkForUpdate.mockClear();
    worker.activateUpdate.mockClear();
  });

  it("signale une nouvelle version prête quand le service worker l'a téléchargée", () => {
    const service = create();

    updates.next({ type: 'VERSION_DETECTED' });
    expect(service.ready()).toBe(false);

    updates.next({ type: 'VERSION_READY' });
    expect(service.ready()).toBe(true);
  });

  it('cherche une mise à jour quand l’application revient au premier plan', () => {
    create();

    document.dispatchEvent(new Event('visibilitychange'));

    expect(worker.checkForUpdate).toHaveBeenCalledTimes(1);
  });

  it('active la nouvelle version puis recharge la page', async () => {
    const service = create();
    const reload = vi.fn();
    Object.defineProperty(document.defaultView, 'location', {
      value: { reload },
      configurable: true,
    });

    service.apply();
    await Promise.resolve();
    await Promise.resolve();

    expect(worker.activateUpdate).toHaveBeenCalled();
    expect(reload).toHaveBeenCalled();
  });

  it('ne fait rien sans service worker (développement, tests)', () => {
    const service = create(null);

    expect(service.ready()).toBe(false);
  });
});
