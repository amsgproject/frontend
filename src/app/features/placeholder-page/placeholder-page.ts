import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

@Component({
  selector: 'app-placeholder-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-6 sm:px-7">
      <header class="flex items-center justify-between">
        <h1 class="text-[22px] font-bold tracking-[-0.02em] text-[#111827]">{{ title() }}</h1>
      </header>

      <section
        class="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#ECEEF2] bg-[#FAFAFB] p-8 sm:flex-row sm:items-center"
      >
        <div>
          <p class="text-[15px] font-semibold text-[#111827]">{{ title() }}</p>
          <p class="mt-1 text-[13px] text-[#6B7280]">Cet écran est en cours de développement.</p>
        </div>

        <a
          routerLink="/dashboard"
          class="inline-flex items-center rounded-lg bg-[#7C3AED] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#6D28D9]"
        >
          Retour au tableau de bord
        </a>
      </section>
    </div>
  `,
})
export class PlaceholderPage {
  private readonly route = inject(ActivatedRoute);
  private readonly routeTitle = toSignal(
    this.route.data.pipe(map((data) => (data['title'] as string) ?? 'Écran')),
    { initialValue: 'Écran' },
  );

  protected readonly title = computed(() => this.routeTitle());
}
