import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import {
  Terminal,
  TerminalWithCode,
  TerminalsPageData,
  TerminalInput,
  TERMINALS_PAGE_SIZE,
} from './bornes.model';

const FIELDS = 'id name location status online pairingCode lastActivityAt createdAt';

const LIST_QUERY = `
  query ($filter: TerminalFilterInput) {
    terminals(filter: $filter) { total elements { ${FIELDS} } }
  }`;

const CREATE_QUERY = `
  mutation ($input: CreateTerminalInput!) {
    createTerminal(input: $input) { pairingCode terminal { ${FIELDS} } }
  }`;

const REGENERATE_QUERY = `
  mutation ($id: ID!) {
    regeneratePairingCode(id: $id) { pairingCode terminal { ${FIELDS} } }
  }`;

const DISCONNECT_QUERY = `mutation ($id: ID!) { disconnectTerminal(id: $id) { ${FIELDS} } }`;

const REVOKE_QUERY = `mutation ($id: ID!) { revokeTerminal(id: $id) { ${FIELDS} } }`;

const DELETE_QUERY = `mutation ($id: ID!) { deleteTerminal(id: $id) { id } }`;

@Injectable({ providedIn: 'root' })
export class TerminalsService {
  private readonly client = inject(ClientGraphql);

  list(page = 1, pageSize = TERMINALS_PAGE_SIZE): Observable<TerminalsPageData> {
    return this.client
      .run<{ terminals: TerminalsPageData }>(LIST_QUERY, { filter: { page, pageSize } })
      .pipe(map((data) => data.terminals));
  }

  create(entry: TerminalInput): Observable<TerminalWithCode> {
    return this.client
      .run<{ createTerminal: TerminalWithCode }>(CREATE_QUERY, { input: entry })
      .pipe(map((data) => data.createTerminal));
  }

  regenerateCode(id: string): Observable<TerminalWithCode> {
    return this.client
      .run<{ regeneratePairingCode: TerminalWithCode }>(REGENERATE_QUERY, { id })
      .pipe(map((data) => data.regeneratePairingCode));
  }

  disconnect(id: string): Observable<Terminal> {
    return this.client
      .run<{ disconnectTerminal: Terminal }>(DISCONNECT_QUERY, { id })
      .pipe(map((data) => data.disconnectTerminal));
  }

  revoke(id: string): Observable<Terminal> {
    return this.client
      .run<{ revokeTerminal: Terminal }>(REVOKE_QUERY, { id })
      .pipe(map((data) => data.revokeTerminal));
  }

  delete(id: string): Observable<void> {
    return this.client.run<unknown>(DELETE_QUERY, { id }).pipe(map(() => undefined));
  }
}
