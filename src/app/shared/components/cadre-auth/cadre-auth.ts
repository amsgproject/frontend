import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Cadre commun des pages publiques : logo, titre et contenu centré (sans menu latéral). */
@Component({
  selector: 'app-cadre-auth',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen items-center justify-center bg-[#F9FAFB] px-4 py-10">
      <div class="w-full max-w-[400px]">
        <div class="mb-6 flex flex-col items-center text-center">
          <div
            class="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7838] to-[#F2551C] text-white shadow-xs"
            aria-hidden="true"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="6" width="11" height="12" rx="3" fill="currentColor" />
              <path d="M16 10.2L20 7.8V16.2L16 13.8V10.2Z" fill="currentColor" />
              <circle cx="9.5" cy="12" r="2.2" fill="#F2551C" />
            </svg>
          </div>
          <h1 class="text-[20px] font-semibold text-[#111827]">{{ titre() }}</h1>
          @if (sousTitre()) {
            <p class="mt-1 text-[13px] text-[#6B7280]">{{ sousTitre() }}</p>
          }
        </div>
        <div
          class="rounded-2xl border border-[#ECEEF2] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        >
          <ng-content />
        </div>
        <p class="mt-5 text-center text-[11px] text-[#9CA3AF]">&copy;2026 Time Tracker</p>
      </div>
    </div>
  `,
})
export class CadreAuth {
  readonly titre = input.required<string>();
  readonly sousTitre = input<string>('');
}
