import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/api/message-erreur';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { PasswordField } from '../auth/champ-mot-de-passe';
import { MIN_PASSWORD_LENGTH, passwordsMatch } from '../auth/regles-mot-de-passe';

/** Changement du mot de passe : les autres sessions du compte sont fermées par l'API. */
@Component({
  selector: 'app-onglet-mot-de-passe',
  standalone: true,
  imports: [ReactiveFormsModule, PasswordField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="formulaire" (ngSubmit)="valider()" class="max-w-xl space-y-4" novalidate>
      <app-champ-mot-de-passe
        idChamp="mdp-ancien"
        label="Mot de passe actuel"
        [controle]="formulaire.controls.oldPassword"
      />
      <app-champ-mot-de-passe
        idChamp="mdp-nouveau"
        label="Nouveau mot de passe"
        autocompletion="new-password"
        [controle]="formulaire.controls.newPassword"
      />
      <p class="text-[11.5px] text-[#6B7280]">
        {{ minLength }} caractères minimum, sans votre nom ni votre e-mail. Vos autres sessions
        seront fermées.
      </p>
      <app-champ-mot-de-passe
        idChamp="mdp-confirmation"
        label="Confirmer le nouveau mot de passe"
        autocompletion="new-password"
        [controle]="formulaire.controls.confirmation"
      />
      @if (formulaire.hasError('different') && formulaire.controls.confirmation.touched) {
        <p class="text-[11.5px] text-rose-600">Les deux mots de passe ne correspondent pas.</p>
      }

      @if (error(); as message) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
          {{ message }}
        </p>
      }
      @if (succes()) {
        <p role="status" class="rounded-lg bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-700">
          Votre mot de passe a été modifié.
        </p>
      }

      <button type="submit" class="bouton-principal" [disabled]="enCours()">
        {{ enCours() ? 'Enregistrement…' : 'Changer le mot de passe' }}
      </button>
    </form>
  `,
})
export class PasswordTab {
  private readonly auth = inject(AuthenticationService);

  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group(
    {
      oldPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
      confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch('newPassword', 'confirmation') },
  );
  protected readonly enCours = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly succes = signal(false);

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { oldPassword, newPassword } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.error.set(null);
    this.succes.set(false);
    this.auth.changeMyPassword(oldPassword, newPassword).subscribe({
      next: () => {
        this.formulaire.reset();
        this.enCours.set(false);
        this.succes.set(true);
      },
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.enCours.set(false);
      },
    });
  }
}
