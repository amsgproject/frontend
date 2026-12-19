import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
  computed,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { PointagesService, ClockingDetail } from './pointages.service';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function firstOfMonthStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

@Component({
  selector: 'app-pointages-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pointages-page.html',
})
export class PointagesPage implements OnInit {
  private readonly service = inject(PointagesService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly clockings = signal<ClockingDetail[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly filterForm = this.fb.nonNullable.group({
    fromDate: [firstOfMonthStr(), Validators.required],
    toDate: [todayStr(), Validators.required],
    teacherId: [''],
  });

  protected readonly total = computed(() => this.clockings().length);

  ngOnInit(): void {
    this.search();
  }

  protected search(): void {
    const { fromDate, toDate, teacherId } = this.filterForm.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.service
      .fetchClockings(fromDate, toDate, teacherId || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.clockings.set(data);
          this.loading.set(false);
        },
        error: (err: { message?: string }) => {
          this.error.set(err?.message ?? 'Erreur lors du chargement');
          this.loading.set(false);
        },
      });
  }

  protected formatMinutes(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }

  protected endTime(startTime: string, durationMinutes: number): string {
    const [h, m] = startTime.split(':').map(Number);
    const totalMin = h * 60 + m + durationMinutes;
    return `${String(Math.floor(totalMin / 60)).padStart(2, '0')}:${String(totalMin % 60).padStart(2, '0')}`;
  }

  protected formatTime(isoString: string): string {
    return new Date(isoString).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
