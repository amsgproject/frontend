/** Codes d'erreur renvoyés par l'API (`docs/CODES-ERREUR.csv` du dépôt time-tracker-api). */
export const ERROR_CODES = [
  'INVALID_REQUEST',
  'NOT_AUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'EMAIL_ALREADY_USED',
  'PHONE_ALREADY_USED',
  'USER_NOT_FOUND',
  'TEACHER_PROFILE_FORBIDDEN',
  'ACTION_ON_SELF_FORBIDDEN',
  'LAST_ADMIN',
  'TERMINAL_NOT_FOUND',
  'TERMINAL_REVOKED',
  'PAIRING_CODE_INVALID',
  'TERMINAL_SESSION_INVALID',
  'TERMINAL_QR_INVALID',
  'INVALID_CREDENTIALS',
  'INVALID_SESSION',
  'PASSWORD_CHANGE_REQUIRED',
  'WEAK_PASSWORD',
  'OLD_PASSWORD_INCORRECT',
  'INVALID_RESET_TOKEN',
  'TOO_MANY_REQUESTS',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** Codes produits par le front lui-même (pas par l'API). */
export type LocalErrorCode = 'RESEAU' | 'INCONNUE';
