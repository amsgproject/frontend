export interface QrBorne {
  /** Contenu signé par le serveur, à encoder tel quel dans le QR. */
  contenu: string;
  /** Temps restant avant la rotation, calculé par le serveur (l'horloge de l'appareil ne compte pas). */
  expireDansMs: number;
  rotationSecondes: number;
  nomBorne: string;
  emplacementBorne: string | null;
}

export interface SessionBorne {
  sessionExpireLe: string;
  borne: { nom: string; emplacement: string | null };
}

/** Longueur et alphabet du code d'appairage affiché à l'administrateur (sensible à la casse). */
export const LONGUEUR_CODE_APPAIRAGE = 8;
export const MOTIF_CODE_APPAIRAGE = /^[A-Za-z0-9]{8}$/;

/** Délai avant de redemander un QR quand le réseau est coupé. */
export const DELAI_NOUVELLE_TENTATIVE_MS = 5000;

/** Marge après l'expiration annoncée, pour être sûr d'obtenir le créneau suivant. */
export const MARGE_ROTATION_MS = 150;
