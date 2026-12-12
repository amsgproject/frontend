export interface TerminalQr {
  /** Contenu signé par le serveur, à encoder tel quel dans le QR. */
  content: string;
  /** Temps restant avant la rotation, calculé par le serveur (l'horloge de l'appareil ne compte pas). */
  expiresInMs: number;
  rotationSeconds: number;
  terminalName: string;
  terminalLocation: string | null;
}

export interface TerminalSession {
  sessionExpiresAt: string;
  terminal: { name: string; location: string | null };
}

/** Longueur et alphabet du code d'appairage affiché à l'administrateur (sensible à la casse). */
export const PAIRING_CODE_LENGTH = 8;
export const PAIRING_CODE_PATTERN = /^[A-Za-z0-9]{8}$/;

/** Délai avant de redemander un QR quand le réseau est coupé. */
export const RETRY_DELAY_MS = 5000;

/** Marge après l'expiration annoncée, pour être sûr d'obtenir le créneau suivant. */
export const MARGE_ROTATION_MS = 150;
