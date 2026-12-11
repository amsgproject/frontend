export type TerminalStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';

export interface TeacherStats {
  total: number;
  active: number;
  inactive: number;
}

export interface TerminalSummary {
  id: string;
  name: string;
  location: string | null;
  status: TerminalStatus;
  online: boolean;
  lastActivityAt: string | null;
}

export interface TerminalStats {
  total: number;
  online: number;
  offline: number;
  pending: number;
  revoked: number;
  terminals: TerminalSummary[];
}

/** État d'une carte : chacune se charge et échoue indépendamment des autres. */
export type Loadable<T> =
  { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: T };

export function summarizeTerminals(terminals: TerminalSummary[]): TerminalStats {
  const usable = terminals.filter((t) => t.status === 'ACTIVE');
  return {
    total: terminals.length,
    online: usable.filter((t) => t.online).length,
    offline: usable.filter((t) => !t.online).length,
    pending: terminals.filter((t) => t.status === 'PENDING').length,
    revoked: terminals.filter((t) => t.status === 'REVOKED').length,
    terminals,
  };
}
