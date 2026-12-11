import { DatePipe } from '@angular/common';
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
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { errorMessage } from '../../core/api/message-erreur';
import { ServicePermissions } from '../../core/auth/service-permissions';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import {
  Loadable,
  TeacherStats,
  TerminalStats,
  TerminalStatus,
  TerminalSummary,
} from './dashboard.model';
import { DashboardService } from './dashboard.service';

const LOADING: Loadable<never> = { state: 'loading' };

const TERMINAL_STATUS_LABELS: Record<TerminalStatus, string> = {
  PENDING: "En attente d'appairage",
  ACTIVE: 'Active',
  REVOKED: 'Révoquée',
};

/** Les bornes les plus utiles à voir d'abord : en ligne, puis hors ligne, puis en attente, puis révoquées. */
const TERMINAL_ORDER = (t: TerminalSummary) =>
  t.status === 'ACTIVE' ? (t.online ? 0 : 1) : t.status === 'PENDING' ? 2 : 3;

const SHOWN_TERMINALS = 5;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly service = inject(DashboardService);
  private readonly permissions = inject(ServicePermissions);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly timeZone = FUSEAU_ECOLE;
  protected readonly statusLabels = TERMINAL_STATUS_LABELS;

  protected readonly canSeeTeachers = this.permissions.can('read', 'Professeur');
  protected readonly canSeeManagers = this.permissions.can('read', 'Utilisateur');
  protected readonly canSeeTerminals = this.permissions.can('read', 'Borne');
  protected readonly canSeePrograms = this.permissions.can('read', 'Programme');
  protected readonly canSeeClasses = this.permissions.can('read', 'Classe');
  protected readonly canSeeCourses = this.permissions.can('read', 'Cours');

  protected readonly teachers = signal<Loadable<TeacherStats>>(LOADING);
  protected readonly managers = signal<Loadable<number>>(LOADING);
  protected readonly terminals = signal<Loadable<TerminalStats>>(LOADING);
  protected readonly programs = signal<Loadable<number>>(LOADING);
  protected readonly classes = signal<Loadable<number>>(LOADING);
  protected readonly courses = signal<Loadable<number>>(LOADING);

  protected readonly shownTerminals = computed(() => {
    const current = this.terminals();
    if (current.state !== 'ready') return [];
    return [...current.data.terminals]
      .sort((a, b) => TERMINAL_ORDER(a) - TERMINAL_ORDER(b) || a.name.localeCompare(b.name))
      .slice(0, SHOWN_TERMINALS);
  });

  protected readonly hiddenTerminals = computed(() => {
    const current = this.terminals();
    return current.state === 'ready' ? Math.max(0, current.data.total - SHOWN_TERMINALS) : 0;
  });

  protected readonly nothingToShow =
    !this.canSeeTeachers &&
    !this.canSeeManagers &&
    !this.canSeeTerminals &&
    !this.canSeePrograms &&
    !this.canSeeClasses &&
    !this.canSeeCourses;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (this.canSeeTeachers) this.fill(this.service.teachers(), this.teachers);
    if (this.canSeeManagers) this.fill(this.service.managers(), this.managers);
    if (this.canSeeTerminals) this.fill(this.service.terminals(), this.terminals);
    if (this.canSeePrograms) this.fill(this.service.programs(), this.programs);
    if (this.canSeeClasses) this.fill(this.service.classes(), this.classes);
    if (this.canSeeCourses) this.fill(this.service.courses(), this.courses);
  }

  private fill<T>(source: Observable<T>, target: ReturnType<typeof signal<Loadable<T>>>): void {
    target.set(LOADING);
    source.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => target.set({ state: 'ready', data }),
      error: (e: unknown) => target.set({ state: 'error', message: errorMessage(e) }),
    });
  }
}
