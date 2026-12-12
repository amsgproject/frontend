import { Injectable, inject } from '@angular/core';
import { Observable, expand, map, reduce, takeWhile } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import {
  TeacherStats,
  TerminalStats,
  TerminalSummary,
  summarizeTerminals,
} from './dashboard.model';

const PAGE_SIZE = 100;

const TEACHERS_QUERY = `
  query {
    all: users(filter: { role: TEACHER, pageSize: 1 }) { total }
    active: users(filter: { role: TEACHER, active: true, pageSize: 1 }) { total }
  }`;

const MANAGERS_QUERY = `query { users(filter: { role: MANAGER, pageSize: 1 }) { total } }`;

const TERMINALS_QUERY = `
  query ($filter: TerminalFilterInput) {
    terminals(filter: $filter) {
      total
      elements { id name location status online lastActivityAt }
    }
  }`;

const PROGRAMS_QUERY = `query { programs(filter: { pageSize: 1 }) { total } }`;
const CLASSES_QUERY = `query { schoolClasses(filter: { pageSize: 1 }) { total } }`;
const COURSES_QUERY = `query { courses { id } }`;

interface TerminalsPage {
  terminals: { total: number; elements: TerminalSummary[] };
}

/** Chiffres du tableau de bord : uniquement ce que l'API sait déjà fournir, une requête par carte. */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly client = inject(ClientGraphql);

  teachers(): Observable<TeacherStats> {
    return this.client
      .run<{ all: { total: number }; active: { total: number } }>(TEACHERS_QUERY)
      .pipe(
        map(({ all, active }) => ({
          total: all.total,
          active: active.total,
          inactive: all.total - active.total,
        })),
      );
  }

  managers(): Observable<number> {
    return this.client
      .run<{ users: { total: number } }>(MANAGERS_QUERY)
      .pipe(map((data) => data.users.total));
  }

  programs(): Observable<number> {
    return this.client
      .run<{ programs: { total: number } }>(PROGRAMS_QUERY)
      .pipe(map((data) => data.programs.total));
  }

  classes(): Observable<number> {
    return this.client
      .run<{ schoolClasses: { total: number } }>(CLASSES_QUERY)
      .pipe(map((data) => data.schoolClasses.total));
  }

  courses(): Observable<number> {
    return this.client
      .run<{ courses: { id: string }[] }>(COURSES_QUERY)
      .pipe(map((data) => data.courses.length));
  }

  /** Parcourt toutes les pages pour que les compteurs ne dépendent pas de la taille d'une page. */
  terminals(): Observable<TerminalStats> {
    const fetchPage = (page: number) =>
      this.client
        .run<TerminalsPage>(TERMINALS_QUERY, { filter: { page, pageSize: PAGE_SIZE } })
        .pipe(map((data) => ({ page, ...data.terminals })));

    return fetchPage(1).pipe(
      expand((result) =>
        result.page * PAGE_SIZE < result.total ? fetchPage(result.page + 1) : [],
      ),
      takeWhile((result) => result.elements.length > 0, true),
      reduce((all, result) => [...all, ...result.elements], [] as TerminalSummary[]),
      map(summarizeTerminals),
    );
  }
}
