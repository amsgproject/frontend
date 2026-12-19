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

const DAY_NAMES = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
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
