import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppUpdate } from '../../../core/pwa/app-update';

@Component({
  selector: 'app-update-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (update.ready()) {
      <div
        role="status"
        class="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.5rem)] z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-[#111827] px-4 py-3 text-white shadow-lg"
      >
        <p class="text-[13px]">Une nouvelle version est disponible.</p>
        <button type="button" class="bouton-principal !h-8 !px-3" (click)="update.apply()">
          Mettre à jour
        </button>
      </div>
    }
  `,
})
export class UpdateBanner {
  protected readonly update = inject(AppUpdate);
}
