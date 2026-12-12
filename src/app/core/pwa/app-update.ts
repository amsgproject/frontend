import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, fromEvent } from 'rxjs';

/** Mises à jour de l'application installée : sans elles, la nouvelle version n'arrive qu'à la deuxième ouverture. */
@Injectable({ providedIn: 'root' })
export class AppUpdate {
  private readonly worker = inject(SwUpdate, { optional: true });
  private readonly document = inject(DOCUMENT);

  readonly ready = signal(false);

  constructor() {
    const worker = this.worker;
    if (!worker?.isEnabled) return;

    worker.versionUpdates
      .pipe(
        filter((event): event is VersionReadyEvent => event.type === 'VERSION_READY'),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.ready.set(true));

    // Une application installée reste ouverte des jours : on cherche une version au retour au premier plan.
    fromEvent(this.document, 'visibilitychange')
      .pipe(
        filter(() => this.document.visibilityState === 'visible'),
        takeUntilDestroyed(),
      )
      .subscribe(() => void worker.checkForUpdate().catch(() => false));
  }

  apply(): void {
    const reload = () => this.document.defaultView?.location.reload();
    if (!this.worker?.isEnabled) return reload();
    void this.worker.activateUpdate().then(reload, reload);
  }
}
