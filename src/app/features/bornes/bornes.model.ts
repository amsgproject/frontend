export type TerminalStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';

export interface Terminal {
  id: string;
  name: string;
  location: string | null;
  status: TerminalStatus;
  online: boolean;
  /** Code en attente d'être saisi sur l'appareil ; null une fois utilisé ou si la borne est révoquée. */
  pairingCode: string | null;
  lastActivityAt: string | null;
  createdAt: string;
}

export interface TerminalWithCode {
  terminal: Terminal;
  pairingCode: string;
}

export interface TerminalInput {
  name: string;
  location?: string;
}

export const STATUS_LABELS: Record<TerminalStatus, string> = {
  PENDING: "En attente d'appairage",
  ACTIVE: 'Active',
  REVOKED: 'Révoquée',
};

export interface TerminalsPageData {
  elements: Terminal[];
  total: number;
}

export const TERMINALS_PAGE_SIZE = 20;
