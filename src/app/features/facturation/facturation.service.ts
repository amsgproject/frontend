import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { ClientGraphql } from '../../core/api/client-graphql';
import { readApiUrl } from '../../core/config/config-execution';

export interface BillingLine {
  clockingId: string;
  clockingDate: string;
  affectationId: string;
  teacherId: string;
  teacherFirstName: string;
  teacherLastName: string;
  courseId: string;
  courseTitle: string;
  durationMinutes: number;
  hourlyRate: number;
  amountFcfa: number;
}

export interface TeacherBillingSummary {
  teacherId: string;
  teacherFirstName: string;
  teacherLastName: string;
  lines: BillingLine[];
  totalAmountFcfa: number;
  totalMinutes: number;
}

const QUERY_BILLING = `
query ($filter: BillingFilterInput!) {
  billing(filter: $filter) {
    teacherId teacherFirstName teacherLastName totalAmountFcfa totalMinutes
    lines {
      clockingId clockingDate affectationId teacherId
      teacherFirstName teacherLastName courseId courseTitle
      durationMinutes hourlyRate amountFcfa
    }
  }
}`;

@Injectable({ providedIn: 'root' })
export class BillingService {
  private readonly gql = inject(ClientGraphql);
  private readonly http = inject(HttpClient);

  fetchBilling(
    fromDate: string,
    toDate: string,
    teacherId?: string,
  ): Observable<TeacherBillingSummary[]> {
    const filter: Record<string, unknown> = { fromDate, toDate };
    if (teacherId) filter['teacherId'] = teacherId;
    return this.gql
      .run<{ billing: TeacherBillingSummary[] }>(QUERY_BILLING, { filter })
      .pipe(map((d) => d.billing));
  }

  /** Opens the PDF bulletin URL in a new tab. */
  pdfUrl(fromDate: string, toDate: string, teacherId?: string): string {
    const base = readApiUrl().replace('/graphql', '');
    const params = new URLSearchParams({ from: fromDate, to: toDate });
    if (teacherId) params.set('teacherId', teacherId);
    return `${base}/facturation/bulletin.pdf?${params.toString()}`;
  }
}
