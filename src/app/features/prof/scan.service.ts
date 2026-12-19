import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

export interface ClockInResult {
  accepted: boolean;
  rejectionCode: string | null;
  message: string;
}

const CLOCK_IN_MUTATION = `
  mutation ($input: ClockInInput!) {
    clockIn(input: $input) { accepted rejectionCode message }
  }`;

@Injectable({ providedIn: 'root' })
export class ScanService {
  private readonly client = inject(ClientGraphql);

  /** Le serveur vérifie le QR et décide si le pointage peut être enregistré. */
  clockIn(content: string): Observable<ClockInResult> {
    return this.client
      .run<{ clockIn: ClockInResult }>(CLOCK_IN_MUTATION, { input: { content } })
      .pipe(map((data) => data.clockIn));
  }
}
