import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Indication d'interface : c'est l'API qui applique la politique complète. */
export const MIN_PASSWORD_LENGTH = 12;

export const passwordsMatch =
  (newPassword: string, confirmation: string): ValidatorFn =>
  (groupe: AbstractControl): ValidationErrors | null =>
    groupe.get(newPassword)?.value === groupe.get(confirmation)?.value ? null : { different: true };
