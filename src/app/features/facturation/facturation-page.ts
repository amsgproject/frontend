import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { BillingService, TeacherBillingSummary } from './facturation.service';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function firstOfMonthStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

@Component({
  selector: 'app-facturation-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './facturation-page.html',
})
export class FacturationPage implements OnInit {
  private readonly service = inject(BillingService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly summaries = signal<TeacherBillingSummary[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly filterForm = this.fb.nonNullable.group({
    fromDate: [firstOfMonthStr(), Validators.required],
    toDate: [todayStr(), Validators.required],
    teacherId: [''],
  });

  ngOnInit(): void {
    this.search();
  }

  protected search(): void {
    const { fromDate, toDate, teacherId } = this.filterForm.getRawValue();
    this.loading.set(true);
    this.error.set(null);
    this.service
      .fetchBilling(fromDate, toDate, teacherId || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.summaries.set(data);
          this.loading.set(false);
        },
        error: (err: { message?: string }) => {
          this.error.set(err?.message ?? 'Erreur lors du chargement');
          this.loading.set(false);
        },
      });
  }

  protected downloadPdf(): void {
    const { fromDate, toDate, teacherId } = this.filterForm.getRawValue();
    const url = this.service.pdfUrl(fromDate, toDate, teacherId || undefined);
    window.open(url, '_blank');
  }

  protected totalGlobal(): number {
    return this.summaries().reduce((sum, s) => sum + s.totalAmountFcfa, 0);
  }

  protected formatMinutes(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }

  protected formatFcfa(amount: number): string {
    return amount.toLocaleString('fr-FR') + ' FCFA';
  }
}
