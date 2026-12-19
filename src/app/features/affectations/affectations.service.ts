import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

export interface AffectationView {
  id: string;
  dayOfWeek: number;
  startTime: string;
  durationMinutes: number;
  courseId: string;
  classId: string;
  teacher: { id: string; user: { firstName: string; lastName: string } };
  room: { id: string; name: string };
  academicYear: { id: string; label: string };
}

export interface Option {
  readonly id: string;
  readonly label: string;
}

/** Listes proposées dans le formulaire : l'administrateur choisit, il ne saisit jamais d'identifiant. */
export interface AffectationCatalog {
  readonly academicYears: readonly (Option & { readonly isActive: boolean })[];
  readonly teachers: readonly Option[];
  readonly classes: readonly Option[];
  readonly courses: readonly Option[];
  readonly rooms: readonly Option[];
}

interface Page<T> {
  readonly elements: readonly T[];
}

const QUERY_CATALOG = `query ($users: UserFilterInput!, $classes: SchoolClassFilterInput!) {
  academicYears { id label isActive }
  users(filter: $users) { elements { firstName lastName active teacher { id } } }
  schoolClasses(filter: $classes) { elements { id name description } }
  courses { id title }
  rooms { id name }
}`;

const DAY_NAMES = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const dayName = (d: number): string => DAY_NAMES[d] ?? '';

const FRAGMENT = `{
  id dayOfWeek startTime durationMinutes courseId classId
  teacher { id user { firstName lastName } }
  room { id name }
  academicYear { id label }
}`;

const QUERY_ALL = `query ($yearId: ID) { affectations(filter: { academicYearId: $yearId }) ${FRAGMENT} }`;
const MUTATION_CREATE = `mutation ($input: CreateAffectationInput!) { createAffectation(input: $input) ${FRAGMENT} }`;
const MUTATION_UPDATE = `mutation ($id: ID!, $input: UpdateAffectationInput!) { updateAffectation(id: $id, input: $input) ${FRAGMENT} }`;
const MUTATION_DELETE = `mutation ($id: ID!) { deleteAffectation(id: $id) }`;

@Injectable({ providedIn: 'root' })
export class AffectationsService {
  private readonly client = inject(ClientGraphql);

  findAll(yearId?: string): Observable<AffectationView[]> {
    return this.client
      .run<{ affectations: AffectationView[] }>(QUERY_ALL, { yearId })
      .pipe(map((d) => d.affectations));
  }

  catalog(): Observable<AffectationCatalog> {
    return this.client
      .run<{
        academicYears: readonly { id: string; label: string; isActive: boolean }[];
        users: Page<{
          firstName: string;
          lastName: string;
          active: boolean;
          teacher: { id: string } | null;
        }>;
        schoolClasses: Page<{ id: string; name: string; description: string | null }>;
        courses: readonly { id: string; title: string }[];
        rooms: readonly { id: string; name: string }[];
      }>(QUERY_CATALOG, {
        users: { page: 1, pageSize: 100, role: 'TEACHER', active: true },
        classes: { page: 1, pageSize: 100 },
      })
      .pipe(
        map((d) => ({
          academicYears: d.academicYears.map(({ id, label, isActive }) => ({
            id,
            label: isActive ? `${label} (active)` : label,
            isActive,
          })),
          // L'affectation référence la fiche professeur, pas le compte.
          teachers: d.users.elements.flatMap((u) =>
            u.teacher ? [{ id: u.teacher.id, label: `${u.firstName} ${u.lastName}` }] : [],
          ),
          classes: d.schoolClasses.elements.map((c) => ({
            id: c.id,
            label: c.description ? `${c.name} · ${c.description}` : c.name,
          })),
          courses: d.courses.map((c) => ({ id: String(c.id), label: c.title })),
          rooms: d.rooms.map((r) => ({ id: r.id, label: r.name })),
        })),
      );
  }

  create(input: Record<string, unknown>): Observable<AffectationView> {
    return this.client
      .run<{ createAffectation: AffectationView }>(MUTATION_CREATE, { input })
      .pipe(map((d) => d.createAffectation));
  }

  update(id: string, input: Record<string, unknown>): Observable<AffectationView> {
    return this.client
      .run<{ updateAffectation: AffectationView }>(MUTATION_UPDATE, { id, input })
      .pipe(map((d) => d.updateAffectation));
  }

  delete(id: string): Observable<boolean> {
    return this.client
      .run<{ deleteAffectation: boolean }>(MUTATION_DELETE, { id })
      .pipe(map((d) => d.deleteAffectation));
  }
}
