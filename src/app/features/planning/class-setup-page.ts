import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, finalize, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { errorMessage } from '../../core/api/message-erreur';
import { ClassProgram, PlanningApi } from './planning-api';

@Component({
  selector: 'app-class-setup-page',
  imports: [RouterLink],
  templateUrl: './class-setup-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassSetupPage {
  private readonly api = inject(PlanningApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly version = signal(0);

  protected readonly classId = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('classe') ?? '',
  );
  protected readonly programId = signal('');
  protected readonly saving = signal(false);
  protected readonly notice = signal('');
  protected readonly failure = signal('');

  protected readonly catalog = toSignal(
    toObservable(this.version).pipe(
      switchMap(() =>
        forkJoin({
          classes: this.api.classes(),
          programs: this.api.programs(),
          courses: this.api.courses(),
        }).pipe(
          map((data) => ({ state: 'ready' as const, data })),
          catchError((error: unknown) =>
            of({ state: 'error' as const, message: errorMessage(error) }),
          ),
        ),
      ),
    ),
  );

  private readonly selectedClass = computed(() => ({
    id: this.classId(),
    version: this.version(),
  }));
  protected readonly program = toSignal(
    toObservable(this.selectedClass).pipe(
      switchMap(({ id }) =>
        id
          ? this.api.classProgram(id).pipe(
              map((data) => ({ state: 'ready' as const, data })),
              startWith({ state: 'loading' as const }),
              catchError((error: unknown) =>
                of({ state: 'error' as const, message: errorMessage(error) }),
              ),
            )
          : of(null),
      ),
    ),
  );

  protected selectClass(id: string): void {
    this.notice.set('');
    this.failure.set('');
    this.classId.set(id);
  }

  protected createClass(name: string, department: string, form: HTMLFormElement): void {
    const description = department.trim();
    this.save(
      this.api.createClass({ name: name.trim(), ...(description && { description }) }),
      'Classe créée.',
      (id) => {
        this.classId.set(id);
        form.reset();
      },
    );
  }

  protected createProgram(title: string, form: HTMLFormElement): void {
    this.save(this.api.createProgram(title.trim()), 'Programme créé.', (id) => {
      this.programId.set(id);
      form.reset();
    });
  }

  protected createCourse(
    title: string,
    description: string,
    hourlyRate: number,
    form: HTMLFormElement,
  ): void {
    this.save(
      this.api.createCourse({
        title: title.trim(),
        description: description.trim(),
        hourlyRate: Math.max(0, Math.round(hourlyRate)),
      }),
      'Matière créée.',
      () => form.reset(),
    );
  }

  protected assign(): void {
    if (!this.classId() || !this.programId()) return;
    this.save(
      this.api.assignProgram(this.classId(), this.programId()),
      'Programme attribué à la classe.',
    );
  }

  protected addCourse(
    program: ClassProgram,
    courseId: string,
    annualHours: number,
    form: HTMLFormElement,
  ): void {
    this.save(
      this.api.addTeaching(program.id, courseId, annualHours),
      'Matière ajoutée au programme.',
      () => form.reset(),
    );
  }

  protected availableCourse(id: string, program: ClassProgram): boolean {
    return !program.teachings.some((teaching) => teaching.courseId === id);
  }

  protected courseName(id: string): string {
    const catalog = this.catalog();
    return catalog?.state === 'ready'
      ? (catalog.data.courses.find((course) => course.id === id)?.title ?? 'Ancienne matière')
      : 'Matière';
  }

  protected reload(): void {
    this.version.update((version) => version + 1);
  }

  private save<T>(request: Observable<T>, message: string, onSuccess?: (result: T) => void): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.failure.set('');
    this.notice.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (result) => {
          onSuccess?.(result);
          this.notice.set(message);
          this.reload();
        },
        error: (error: unknown) => this.failure.set(errorMessage(error)),
      });
  }
}
