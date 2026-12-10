export interface MonProfil {
  email: string;
  prenom: string;
  nom: string;
  role: string;
  creeLe: string;
  professeur: { telephone: string | null } | null;
}

export const LIBELLES_ROLE: Record<string, string> = {
  ADMIN: 'Administrateur',
  GESTIONNAIRE: 'Gestionnaire',
  PROFESSEUR: 'Professeur',
};
