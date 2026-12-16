import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toObservable, toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, catchError, finalize, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { errorMessage } from '../../core/api/message-erreur';
import { ServicePermissions } from '../../core/auth/service-permissions';
import { addDays, endTime, mondayOf, today } from './calendar';
import { ClassProgram, PlanningApi, ScheduledSession } from './planning-api';

type Load<T> =
  { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: T };

function loading<T>(request: Observable<T>): Observable<Load<T>> {
  return request.pipe(
    map((data): Load<T> => ({ state: 'ready', data })),
    startWith({ state: 'loading' } as const),
    catchError((error: unknown) => of({ state: 'error', message: errorMessage(error) } as const)),
  );
}

@Component({
  selector: 'app-planning-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './planning-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanningPage {
  private readonly api = inject(PlanningApi);
  private readonly permissions = inject(ServicePermissions);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalogVersion = signal(0);
  private readonly weekVersion = signal(0);
  private readonly dateFormatter = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
  private readonly dayFormatter = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

  protected readonly currentDate = today();
  protected readonly classId = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.get('classe') ?? '',
  );
  protected readonly monday = signal(mondayOf(this.currentDate));
  protected readonly canCreate = computed(() => this.permissions.can('create', 'TeachingSession'));
  protected readonly canUpdate = computed(() => this.permissions.can('update', 'TeachingSession'));
  protected readonly canDelete = computed(() => this.permissions.can('delete', 'TeachingSession'));
  protected readonly editing = signal<ScheduledSession | 'new' | null>(null);
  protected readonly cancelling = signal<ScheduledSession | null>(null);
  protected readonly saving = signal(false);
  protected readonly actionError = signal('');
  protected readonly confirmation = signal('');
  protected readonly endTime = endTime;

  protected readonly form = new FormGroup({
    courseId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    teacherUserId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    durationMinutes: new FormControl<number | null>(null, Validators.min(1)),
  });

  protected readonly catalog = toSignal(
    toObservable(this.catalogVersion).pipe(
      switchMap(() =>
        loading(
          forkJoin({
            classes: this.api.classes(),
            courses: this.api.courses(),
            teachers: this.api.teachers(),
          }),
        ),
      ),
    ),
    { initialValue: { state: 'loading' } as const },
  );

  private readonly selection = computed(() => ({
    classId: this.classId(),
    monday: this.monday(),
    version: this.weekVersion(),
  }));

  protected readonly week = toSignal(
    toObservable(this.selection).pipe(
      switchMap(({ classId, monday }) =>
        classId
          ? loading(
              forkJoin({
                program: this.api.classProgram(classId),
                sessions: this.api.week(classId, monday),
              }),
            )
          : of(null),
      ),
    ),
    { initialValue: null },
  );

  protected readonly courses = computed(() => {
    const catalog = this.catalog();
    return new Map(
      catalog.state === 'ready'
        ? catalog.data.courses.map((course) => [course.id, course.title])
        : [],
    );
  });

  protected readonly activeTeachers = computed(() => {
    const catalog = this.catalog();
    return catalog.state === 'ready'
      ? catalog.data.teachers.filter((teacher) => teacher.active)
      : [];
  });

  protected readonly teacherNames = computed(() => {
    const catalog = this.catalog();
    return new Map(
      catalog.state === 'ready'
        ? catalog.data.teachers.map((teacher) => [
            teacher.id,
            teacher.firstName + ' ' + teacher.lastName,
          ])
        : [],
    );
  });

  protected readonly weekLabel = computed(
    () =>
      `Du ${this.dateFormatter.format(new Date(this.monday() + 'T00:00:00Z'))} au ${this.dateFormatter.format(new Date(addDays(this.monday(), 6) + 'T00:00:00Z'))}`,
  );

  protected readonly days = computed(() => {
    const week = this.week();
    const sessions = week?.state === 'ready' ? week.data.sessions : [];
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(this.monday(), index);
      return {
        date,
        label: this.dayFormatter.format(new Date(date + 'T00:00:00Z')),
        sessions: sessions.filter((session) => session.date === date),
      };
    });
  });

  protected selectClass(id: string): void {
    this.closeForm();
    this.classId.set(id);
  }

  protected shiftWeek(days: number): void {
    this.closeForm();
    this.monday.update((day) => addDays(day, days));
  }

  protected currentWeek(): void {
    this.closeForm();
    this.monday.set(mondayOf(this.currentDate));
  }

  protected retryCatalog(): void {
    this.catalogVersion.update((version) => version + 1);
  }

  protected retryWeek(): void {
    this.weekVersion.update((version) => version + 1);
  }

  protected availableCourses(program: ClassProgram | null) {
    return (program?.teachings ?? []).filter((teaching) => this.courses().has(teaching.courseId));
  }

  protected teacherIsActive(id: string): boolean {
    return this.activeTeachers().some((teacher) => teacher.id === id);
  }

  protected teacherLabel(id: string | null): string {
    return id
      ? (this.teacherNames().get(id) ?? 'Professeur indisponible')
      : 'Professeur à affecter';
  }

  protected openForm(session: ScheduledSession | 'new', date?: string): void {
    this.closeForm();
    this.editing.set(session);
    if (session === 'new') {
      this.form.reset({ date: date ?? this.monday(), startTime: '08:00' });
      return;
    }
    this.form.reset({
      courseId: session.courseId,
      teacherUserId: session.teacherUserId ?? '',
      date: session.date,
      startTime: session.startTime,
      durationMinutes: session.durationMinutes,
    });
  }

  protected closeForm(): void {
    this.editing.set(null);
    this.cancelling.set(null);
    this.actionError.set('');
    this.confirmation.set('');
  }

  protected save(): void {
    const editing = this.editing();
    if (!editing || this.form.invalid || this.saving()) return;
    const { courseId, teacherUserId, date, startTime, durationMinutes } = this.form.getRawValue();
    const changes = {
      date,
      startTime,
      teacherUserId,
      ...(durationMinutes !== null &&
        (editing === 'new' || durationMinutes !== editing.durationMinutes) && { durationMinutes }),
    };
    const request =
      editing === 'new'
        ? this.api.schedule(this.classId(), courseId, changes)
        : this.api.reschedule(editing.id, changes);
    this.runAction(request, editing === 'new' ? 'Séance programmée.' : 'Séance mise à jour.', date);
  }

  protected askCancellation(session: ScheduledSession): void {
    this.closeForm();
    this.cancelling.set(session);
  }

  protected cancelSession(): void {
    const session = this.cancelling();
    if (session && !this.saving()) this.runAction(this.api.cancel(session.id), 'Séance annulée.');
  }

  private runAction(request: Observable<unknown>, message: string, date?: string): void {
    this.saving.set(true);
    this.actionError.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.closeForm();
          if (date) this.monday.set(mondayOf(date));
          this.retryWeek();
          this.confirmation.set(message);
        },
        error: (error: unknown) => this.actionError.set(errorMessage(error)),
      });
  }
}
