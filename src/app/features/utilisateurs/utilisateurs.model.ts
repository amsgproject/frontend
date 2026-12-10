export type Role = 'ADMIN' | 'PROFESSEUR' | 'GESTIONNAIRE';

export const ROLES: { valeur: Role; libelle: string }[] = [
  { valeur: 'ADMIN', libelle: 'Administrateur' },
  { valeur: 'PROFESSEUR', libelle: 'Professeur' },
  { valeur: 'GESTIONNAIRE', libelle: 'Gestionnaire' },
];

export const libelleRole = (role: Role): string =>
  ROLES.find((r) => r.valeur === role)?.libelle ?? role;

export interface Utilisateur {
  id: string;
  email: string;
  prenom: string;
  nom: string;
  role: Role;
  actif: boolean;
  doitChangerMotDePasse: boolean;
  creeLe: string;
}

export interface FicheProfesseur {
  telephone: string | null;
}

export interface DetailUtilisateur extends Utilisateur {
  modifieLe: string;
  professeur: FicheProfesseur | null;
}

export interface FiltreUtilisateurs {
  recherche: string;
  role: Role | '';
  actif: '' | 'true' | 'false';
  page: number;
  taillePage: number;
}

export interface PageUtilisateurs {
  elements: Utilisateur[];
  total: number;
}

export interface ResultatEnvoiIdentifiants {
  utilisateur: Utilisateur;
  courrielEnvoye: boolean;
}

export interface SaisieUtilisateur {
  email: string;
  prenom: string;
  nom: string;
  role: Role;
  professeur?: { telephone?: string };
}
