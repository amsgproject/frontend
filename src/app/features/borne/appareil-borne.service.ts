import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { TerminalQr, TerminalSession } from './borne.model';

const PAIR_MUTATION = `
  mutation ($input: PairTerminalInput!) {
    pairTerminal(input: $input) { sessionExpiresAt terminal { name location } }
  }`;

const REQUETE_QR = `
  query { qrTerminal { content expiresInMs rotationSeconds terminalName terminalLocation } }`;

/**
 * La borne n'est pas un utilisateur : pas de jeton d'accès. Son identité est un cookie HttpOnly
 * posé par l'API à l'appairage, que ce code ne peut ni lire ni stocker.
 */
@Injectable({ providedIn: 'root' })
export class TerminalDeviceService {
  private readonly client = inject(ClientGraphql);

  pair(code: string): Observable<TerminalSession> {
    return this.client
      .run<{ pairTerminal: TerminalSession }>(
        PAIR_MUTATION,
        { input: { code } },
        { publique: true },
      )
      .pipe(map((data) => data.pairTerminal));
  }

  readQr(): Observable<TerminalQr> {
    return this.client
      .run<{ qrTerminal: TerminalQr }>(REQUETE_QR, {}, { publique: true })
      .pipe(map((data) => data.qrTerminal));
  }
}
