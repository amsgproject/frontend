export type StatutBorne = 'EN_ATTENTE' | 'ACTIVE' | 'REVOQUEE';

export interface Borne {
  id: string;
  nom: string;
  emplacement: string | null;
  statut: StatutBorne;
  enLigne: boolean;
  /** Code en attente d'être saisi sur l'appareil ; null une fois utilisé ou si la borne est révoquée. */
  codeAppairage: string | null;
  derniereActiviteLe: string | null;
  creeLe: string;
}

export interface BorneAvecCode {
  borne: Borne;
  codeAppairage: string;
}

export interface SaisieBorne {
  nom: string;
  emplacement?: string;
}

export const LIBELLES_STATUT: Record<StatutBorne, string> = {
  EN_ATTENTE: "En attente d'appairage",
  ACTIVE: 'Active',
  REVOQUEE: 'Révoquée',
};

export interface PageBornes {
  elements: Borne[];
  total: number;
}

export const TAILLE_PAGE_BORNES = 20;
