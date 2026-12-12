import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IconName } from '../../core/models/time-tracker.model';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';

/** Écran de l'espace professeur dont les données n'existent pas encore côté API : aucune donnée simulée. */
@Component({
  selector: 'app-coming-soon-page',
  standalone: true,
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-5">
      <h1 class="text-[20px] font-bold tracking-[-0.02em] text-[#111827]">{{ title }}</h1>
      <div
        class="flex flex-col items-center gap-3 rounded-3xl border border-[#ECEEF2] bg-white px-6 py-12 text-center"
        role="status"
      >
        <span class="text-[#F2551C]"><app-ui-icon [name]="icon" [size]="40" /></span>
        <p class="text-[15px] font-semibold text-[#111827]">Bientôt disponible</p>
        <p class="text-[13px] text-[#6B7280]">{{ description }}</p>
      </div>
    </section>
  `,
})
export class ComingSoonPage {
  private readonly data = inject(ActivatedRoute).snapshot.data as {
    title: string;
    description: string;
    icon: IconName;
  };

  protected readonly title = this.data.title;
  protected readonly description = this.data.description;
  protected readonly icon = this.data.icon;
}
