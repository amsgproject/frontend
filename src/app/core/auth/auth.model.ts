export type RoleUtilisateur = 'ADMIN' | 'PROFESSEUR' | 'GESTIONNAIRE';

export interface UtilisateurConnecte {
  id: string;
  email: string;
  prenom: string;
  nom: string;
  role: RoleUtilisateur;
  doitChangerMotDePasse: boolean;
  /** Règles CASL au format JSON, calculées par l'API. */
  permissions: string;
}

export interface ResultatConnexion {
  accessToken: string;
  expireDans: number;
  utilisateur: UtilisateurConnecte;
}

export interface SaisieProfil {
  prenom?: string;
  nom?: string;
  email?: string;
  motDePasseActuel?: string;
}
