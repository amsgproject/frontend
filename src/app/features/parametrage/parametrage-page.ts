import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { Setting, UNIT_LABELS, readableDuration } from './parametrage.model';
import { SettingsService } from './parametrage.service';

interface Group {
  name: string;
  settings: Setting[];
}

@Component({
  selector: 'app-parametrage-page',
  standalone: true,
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './parametrage-page.html',
})
export class SettingsPage implements OnInit {
  private readonly service = inject(SettingsService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly settings = signal<Setting[] | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  /** Valeurs en cours de saisie, par clé : absentes tant que l'administrateur n'a rien tapé. */
  protected readonly drafts = signal<Readonly<Record<string, string>>>({});
  protected readonly inProgress = signal<string | null>(null);
  protected readonly savedKey = signal<string | null>(null);
  protected readonly rowError = signal<{ key: string; message: string } | null>(null);

  protected readonly groups = computed<Group[]>(() => {
    const byGroup = new Map<string, Setting[]>();
    for (const setting of this.settings() ?? []) {
      byGroup.set(setting.group, [...(byGroup.get(setting.group) ?? []), setting]);
    }
    return [...byGroup].map(([name, settings]) => ({ name, settings }));
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (settings) => {
          this.settings.set(settings);
          this.drafts.set({});
          this.loading.set(false);
        },
        error: (e: Error) => {
          this.error.set(e.message);
          this.loading.set(false);
        },
      });
  }

  protected unit(setting: Setting): string {
    return UNIT_LABELS[setting.unit];
  }

  protected readable(setting: Setting, value: number): string {
    return readableDuration(value, setting.unit);
  }

  protected input(setting: Setting): string {
    return this.drafts()[setting.key] ?? String(setting.value);
  }

  protected typed(setting: Setting): number {
    const text = this.input(setting).trim();
    return text === '' ? Number.NaN : Number(text);
  }

  protected valid(setting: Setting): boolean {
    const value = this.typed(setting);
    return Number.isInteger(value) && value >= setting.min && value <= setting.max;
  }

  protected modified(setting: Setting): boolean {
    return this.valid(setting) && this.typed(setting) !== setting.value;
  }

  protected edit(setting: Setting, text: string): void {
    this.drafts.update((drafts) => ({ ...drafts, [setting.key]: text }));
    this.savedKey.set(null);
    this.rowError.set(null);
  }

  protected save(setting: Setting): void {
    if (!this.modified(setting)) return;
    this.run(setting, this.service.update(setting.key, this.typed(setting)));
  }

  protected reset(setting: Setting): void {
    this.run(setting, this.service.reset(setting.key));
  }

  private run(setting: Setting, operation: Observable<Setting>): void {
    this.inProgress.set(setting.key);
    this.rowError.set(null);
    operation.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.settings.update(
          (list) => list?.map((s) => (s.key === updated.key ? updated : s)) ?? null,
        );
        this.drafts.update((drafts) =>
          Object.fromEntries(Object.entries(drafts).filter(([key]) => key !== updated.key)),
        );
        this.savedKey.set(updated.key);
        this.inProgress.set(null);
      },
      error: (e: Error) => {
        this.rowError.set({ key: setting.key, message: e.message });
        this.inProgress.set(null);
      },
    });
  }
}
