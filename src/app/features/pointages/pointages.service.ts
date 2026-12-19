import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

export interface ClockingDetail {
  id: string;
  affectationId: string;
  teacherId: string;
  terminalId: string;
  clockingDate: string;
  recordedAt: string;
  teacherFirstName: string;
  teacherLastName: string;
  courseId: string;
  startTime: string;
  durationMinutes: number;
  roomName: string;
}

const QUERY_CLOCKINGS = `
query ($filter: ClockingsAdminFilterInput!) {
  clockings(filter: $filter) {
    id affectationId teacherId terminalId
    clockingDate recordedAt
    teacherFirstName teacherLastName
    courseId startTime durationMinutes roomName
  }
}`;

@Injectable({ providedIn: 'root' })
export class PointagesService {
  private readonly gql = inject(ClientGraphql);

  fetchClockings(
    fromDate: string,
    toDate: string,
    teacherId?: string,
  ): Observable<ClockingDetail[]> {
    const filter: Record<string, unknown> = { fromDate, toDate };
    if (teacherId) filter['teacherId'] = teacherId;
    return this.gql
      .run<{ clockings: ClockingDetail[] }>(QUERY_CLOCKINGS, { filter })
      .pipe(map((d) => d.clockings));
  }
}
