import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
} from '@angular/core';
import { UiIcon } from '../ui-icon/ui-icon';

@Component({
  selector: 'app-modale',
  standalone: true,
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/30 p-4"
      (click)="cliquerFond($event)"
      (keydown.escape)="fermer.emit()"
      role="presentation"
    >
      <div
        #boite
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-label]="titre()"
        class="max-h-full w-full max-w-[460px] overflow-y-auto rounded-2xl border border-[#ECEEF2] bg-white p-5 shadow-[0_8px_30px_rgba(16,24,40,0.12)] outline-none"
      >
        <div class="mb-4 flex items-start justify-between gap-3">
          <h2 class="text-[15px] font-semibold text-[#111827]">{{ titre() }}</h2>
          <button
            type="button"
            aria-label="Fermer"
            class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3F4F6]"
            (click)="fermer.emit()"
          >
            <app-ui-icon name="x" [size]="16" />
          </button>
        </div>
        <ng-content />
      </div>
    </div>
  `,
})
export class Modale {
  readonly titre = input.required<string>();
  readonly fermer = output<void>();

  protected cliquerFond(evenement: Event): void {
    if (evenement.target === evenement.currentTarget) this.fermer.emit();
  }

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() =>
      element.nativeElement.querySelector<HTMLElement>('[role="dialog"]')?.focus(),
    );
  }
}
