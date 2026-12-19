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
import {
  AffectationCatalog,
  AffectationsService,
  AffectationView,
  dayName,
} from './affectations.service';

@Component({
  selector: 'app-affectations-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './affectations-page.html',
})
export class AffectationsPage implements OnInit {
  private readonly service = inject(AffectationsService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly affectations = signal<AffectationView[]>([]);
  protected readonly loading = signal(true);
  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly editing = signal<AffectationView | null>(null);
  protected readonly catalog = signal<AffectationCatalog | null>(null);
  protected readonly days = [1, 2, 3, 4, 5, 6] as const;
  protected readonly dayName = dayName;

  protected readonly form = this.fb.nonNullable.group({
    academicYearId: ['', Validators.required],
    teacherId: ['', Validators.required],
    classId: ['', Validators.required],
    courseId: ['', Validators.required],
    roomId: ['', Validators.required],
    dayOfWeek: [1, Validators.required],
    startTime: ['', [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]],
    durationMinutes: [null as number | null],
  });

  ngOnInit(): void {
    this.load();
    this.service
      .catalog()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (catalog) => this.catalog.set(catalog),
        error: (err: { message?: string }) =>
          this.formError.set(err?.message ?? 'Impossible de charger les listes'),
      });
  }

  /** Nom lisible d'une classe ou d'une matière de l'affectation. */
  protected label(list: 'classes' | 'courses', id: string): string {
    const found = this.catalog()?.[list].find((o) => o.id === String(id));
    return found?.label ?? (list === 'courses' ? `Matière ${id}` : 'Classe');
  }

  protected byDay(day: number): AffectationView[] {
    return this.affectations()
      .filter((a) => a.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  private load(): void {
    this.loading.set(true);
    this.service
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.affectations.set(data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected openCreate(): void {
    this.editing.set(null);
    const activeYear = this.catalog()?.academicYears.find((y) => y.isActive);
    this.form.reset({ dayOfWeek: 1, academicYearId: activeYear?.id ?? '' });
    this.formError.set(null);
    this.showForm.set(true);
  }

  protected openEdit(a: AffectationView): void {
    this.editing.set(a);
    this.form.patchValue({
      academicYearId: a.academicYear.id,
      teacherId: a.teacher.id,
      classId: a.classId,
      courseId: String(a.courseId),
      roomId: a.room.id,
      dayOfWeek: a.dayOfWeek,
      startTime: a.startTime,
      durationMinutes: a.durationMinutes,
    });
    this.formError.set(null);
    this.showForm.set(true);
  }

  protected cancel(): void {
    this.showForm.set(false);
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);

    const raw = this.form.getRawValue();
    const input: Record<string, unknown> = {
      academicYearId: raw.academicYearId,
      teacherId: raw.teacherId,
      classId: raw.classId,
      courseId: raw.courseId,
      roomId: raw.roomId,
      dayOfWeek: Number(raw.dayOfWeek),
      startTime: raw.startTime,
      ...(raw.durationMinutes ? { durationMinutes: Number(raw.durationMinutes) } : {}),
    };

    const editingId = this.editing()?.id;
    const req$ = editingId ? this.service.update(editingId, input) : this.service.create(input);

    req$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.load();
      },
      error: (err: { message?: string }) => {
        this.saving.set(false);
        this.formError.set(err?.message ?? 'Une erreur est survenue');
      },
    });
  }

  protected delete(id: string): void {
    this.service
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.load() });
  }

  protected endTime(a: AffectationView): string {
    const [h, m] = a.startTime.split(':').map(Number);
    const totalMin = h * 60 + m + a.durationMinutes;
    return `${String(Math.floor(totalMin / 60)).padStart(2, '0')}:${String(totalMin % 60).padStart(2, '0')}`;
  }
}
