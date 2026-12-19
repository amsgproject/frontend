import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

export interface AcademicYear {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

const QUERY_ALL = `query { academicYears { id label startDate endDate isActive } }`;
const MUTATION_CREATE = `
  mutation ($input: CreateAcademicYearInput!) {
    createAcademicYear(input: $input) { id label startDate endDate isActive }
  }`;
const MUTATION_SET_ACTIVE = `
  mutation ($id: ID!) { setActiveAcademicYear(id: $id) { id label isActive } }`;
const MUTATION_DELETE = `mutation ($id: ID!) { deleteAcademicYear(id: $id) }`;

@Injectable({ providedIn: 'root' })
export class AcademicYearsService {
  private readonly client = inject(ClientGraphql);

  findAll(): Observable<AcademicYear[]> {
    return this.client
      .run<{ academicYears: AcademicYear[] }>(QUERY_ALL)
      .pipe(map((d) => d.academicYears));
  }

  create(input: { label: string; startDate: string; endDate: string }): Observable<AcademicYear> {
    return this.client
      .run<{ createAcademicYear: AcademicYear }>(MUTATION_CREATE, { input })
      .pipe(map((d) => d.createAcademicYear));
  }

  setActive(id: string): Observable<AcademicYear> {
    return this.client
      .run<{ setActiveAcademicYear: AcademicYear }>(MUTATION_SET_ACTIVE, { id })
      .pipe(map((d) => d.setActiveAcademicYear));
  }

  delete(id: string): Observable<boolean> {
    return this.client
      .run<{ deleteAcademicYear: boolean }>(MUTATION_DELETE, { id })
      .pipe(map((d) => d.deleteAcademicYear));
  }
}
