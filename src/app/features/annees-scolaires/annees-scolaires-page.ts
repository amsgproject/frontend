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
import { AcademicYearsService, AcademicYear } from './annees-scolaires.service';

@Component({
  selector: 'app-annees-scolaires-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './annees-scolaires-page.html',
})
export class AnneesScolairesPage implements OnInit {
  private readonly service = inject(AcademicYearsService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly years = signal<AcademicYear[]>([]);
  protected readonly loading = signal(true);
  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    label: ['', [Validators.required, Validators.pattern(/^\d{4}-\d{4}$/)]],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
  });

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.service
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (years) => {
          this.years.set(years);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected submit(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    this.formError.set(null);
    const { label, startDate, endDate } = this.form.value as {
      label: string;
      startDate: string;
      endDate: string;
    };
    this.service
      .create({ label, startDate, endDate })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showForm.set(false);
          this.form.reset();
          this.load();
          this.saving.set(false);
        },
        error: (e: Error) => {
          this.formError.set(e.message);
          this.saving.set(false);
        },
      });
  }

  protected activate(id: string): void {
    this.service
      .setActive(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.load() });
  }

  protected deleteYear(id: string): void {
    this.service
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.load() });
  }
}
