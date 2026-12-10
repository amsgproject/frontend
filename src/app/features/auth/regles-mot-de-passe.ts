import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Indication d'interface : c'est l'API qui applique la politique complète. */
export const LONGUEUR_MIN_MOT_DE_PASSE = 12;

export const motsDePasseIdentiques =
  (nouveau: string, confirmation: string): ValidatorFn =>
  (groupe: AbstractControl): ValidationErrors | null =>
    groupe.get(nouveau)?.value === groupe.get(confirmation)?.value ? null : { different: true };
