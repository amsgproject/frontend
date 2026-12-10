import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { messageErreur } from '../../core/api/message-erreur';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { ChampMotDePasse } from './champ-mot-de-passe';
import { LONGUEUR_MIN_MOT_DE_PASSE, motsDePasseIdentiques } from './regles-mot-de-passe';

@Component({
  selector: 'app-changer-mot-de-passe-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth, ChampMotDePasse],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth [titre]="titre()" [sousTitre]="sousTitre()">
      <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-4" novalidate>
        @if (erreur()) {
          <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
            {{ erreur() }}
          </p>
        }
        @if (!obligatoire()) {
          <app-champ-mot-de-passe
            idChamp="ancien"
            libelle="Mot de passe actuel"
            [controle]="formulaire.controls.ancien"
          />
        }
        <app-champ-mot-de-passe
          idChamp="nouveau"
          libelle="Nouveau mot de passe"
          autocompletion="new-password"
          [controle]="formulaire.controls.nouveau"
        />
        <p class="text-[11.5px] text-[#6B7280]">
          {{ longueurMin }} caractères minimum, sans votre nom ni votre e-mail.
        </p>
        <app-champ-mot-de-passe
          idChamp="confirmation"
          libelle="Confirmer le nouveau mot de passe"
          autocompletion="new-password"
          [controle]="formulaire.controls.confirmation"
        />
        @if (formulaire.hasError('different') && formulaire.controls.confirmation.touched) {
          <p class="text-[11.5px] text-rose-600">Les deux mots de passe ne correspondent pas.</p>
        }
        <button type="submit" class="bouton-principal w-full" [disabled]="enCours()">
          {{ enCours() ? 'Enregistrement…' : 'Changer le mot de passe' }}
        </button>
      </form>
      @if (obligatoire()) {
        <button type="button" class="bouton-secondaire mt-3 w-full" (click)="deconnecter()">
          Se déconnecter
        </button>
      } @else {
        <p class="mt-4 text-center text-[12px]">
          <a routerLink="/dashboard" class="font-medium text-[#F2551C] hover:underline"
            >Retour à l'application</a
          >
        </p>
      }
    </app-cadre-auth>
  `,
})
export class ChangerMotDePassePage {
  private readonly auth = inject(ServiceAuthentification);
  private readonly routeur = inject(Router);

  protected readonly longueurMin = LONGUEUR_MIN_MOT_DE_PASSE;
  protected readonly obligatoire = computed(
    () => this.auth.utilisateur()?.doitChangerMotDePasse ?? false,
  );
  protected readonly titre = computed(() =>
    this.obligatoire() ? 'Choisissez votre mot de passe' : 'Changer mon mot de passe',
  );
  protected readonly sousTitre = computed(() =>
    this.obligatoire()
      ? 'Votre mot de passe est temporaire : choisissez-en un nouveau pour continuer'
      : '',
  );
  protected readonly formulaire = inject(FormBuilder).nonNullable.group(
    {
      ancien: [''],
      nouveau: ['', [Validators.required, Validators.minLength(LONGUEUR_MIN_MOT_DE_PASSE)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques('nouveau', 'confirmation') },
  );
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected valider(): void {
    const ancienRequis = !this.obligatoire();
    this.formulaire.controls.ancien.setValidators(ancienRequis ? Validators.required : null);
    this.formulaire.controls.ancien.updateValueAndValidity();
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { ancien, nouveau } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.changerMonMotDePasse(ancienRequis ? ancien : null, nouveau).subscribe({
      next: () => void this.routeur.navigateByUrl('/dashboard'),
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }

  protected deconnecter(): void {
    this.auth.deconnexion().subscribe(() => void this.routeur.navigateByUrl('/connexion'));
  }
}
