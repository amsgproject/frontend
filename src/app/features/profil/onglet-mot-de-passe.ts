import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { messageErreur } from '../../core/api/message-erreur';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { ChampMotDePasse } from '../auth/champ-mot-de-passe';
import { LONGUEUR_MIN_MOT_DE_PASSE, motsDePasseIdentiques } from '../auth/regles-mot-de-passe';

/** Changement du mot de passe : les autres sessions du compte sont fermées par l'API. */
@Component({
  selector: 'app-onglet-mot-de-passe',
  standalone: true,
  imports: [ReactiveFormsModule, ChampMotDePasse],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="formulaire" (ngSubmit)="valider()" class="max-w-xl space-y-4" novalidate>
      <app-champ-mot-de-passe
        idChamp="mdp-ancien"
        libelle="Mot de passe actuel"
        [controle]="formulaire.controls.ancien"
      />
      <app-champ-mot-de-passe
        idChamp="mdp-nouveau"
        libelle="Nouveau mot de passe"
        autocompletion="new-password"
        [controle]="formulaire.controls.nouveau"
      />
      <p class="text-[11.5px] text-[#6B7280]">
        {{ longueurMin }} caractères minimum, sans votre nom ni votre e-mail. Vos autres sessions
        seront fermées.
      </p>
      <app-champ-mot-de-passe
        idChamp="mdp-confirmation"
        libelle="Confirmer le nouveau mot de passe"
        autocompletion="new-password"
        [controle]="formulaire.controls.confirmation"
      />
      @if (formulaire.hasError('different') && formulaire.controls.confirmation.touched) {
        <p class="text-[11.5px] text-rose-600">Les deux mots de passe ne correspondent pas.</p>
      }

      @if (erreur(); as message) {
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
export class OngletMotDePasse {
  private readonly auth = inject(ServiceAuthentification);

  protected readonly longueurMin = LONGUEUR_MIN_MOT_DE_PASSE;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group(
    {
      ancien: ['', Validators.required],
      nouveau: ['', [Validators.required, Validators.minLength(LONGUEUR_MIN_MOT_DE_PASSE)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques('nouveau', 'confirmation') },
  );
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly succes = signal(false);

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { ancien, nouveau } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.erreur.set(null);
    this.succes.set(false);
    this.auth.changerMonMotDePasse(ancien, nouveau).subscribe({
      next: () => {
        this.formulaire.reset();
        this.enCours.set(false);
        this.succes.set(true);
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }
}
