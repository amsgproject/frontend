import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

export interface ScannedTerminal {
  terminalName: string;
  terminalLocation: string | null;
}

const CHECK_QUERY = `
  query ($input: CheckTerminalQrInput!) {
    checkTerminalQr(input: $input) { terminalName terminalLocation }
  }`;

@Injectable({ providedIn: 'root' })
export class ScanService {
  private readonly client = inject(ClientGraphql);

  /** Le serveur vérifie la signature et la validité du QR : le téléphone ne décide de rien. */
  check(content: string): Observable<ScannedTerminal> {
    return this.client
      .run<{ checkTerminalQr: ScannedTerminal }>(CHECK_QUERY, { input: { content } })
      .pipe(map((data) => data.checkTerminalQr));
  }
}
