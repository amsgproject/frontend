import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api/message-erreur';
import { homeRoute } from '../../core/auth/accueil';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { PasswordField } from './champ-mot-de-passe';
import { MIN_PASSWORD_LENGTH, passwordsMatch } from './regles-mot-de-passe';

@Component({
  selector: 'app-changer-mot-de-passe-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth, PasswordField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth [titre]="titre()" [sousTitre]="sousTitre()">
      <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-4" novalidate>
        @if (error()) {
          <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
            {{ error() }}
          </p>
        }
        @if (!obligatoire()) {
          <app-champ-mot-de-passe
            idChamp="oldPassword"
            label="Mot de passe actuel"
            [controle]="formulaire.controls.oldPassword"
          />
        }
        <app-champ-mot-de-passe
          idChamp="newPassword"
          label="Nouveau mot de passe"
          autocompletion="new-password"
          [controle]="formulaire.controls.newPassword"
        />
        <p class="text-[11.5px] text-[#6B7280]">
          {{ minLength }} caractères minimum, sans votre nom ni votre e-mail.
        </p>
        <app-champ-mot-de-passe
          idChamp="confirmation"
          label="Confirmer le nouveau mot de passe"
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
        <button type="button" class="bouton-secondaire mt-3 w-full" (click)="logout()">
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
export class ChangePasswordPage {
  private readonly auth = inject(AuthenticationService);
  private readonly routeur = inject(Router);

  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly obligatoire = computed(() => this.auth.user()?.mustChangePassword ?? false);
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
      oldPassword: [''],
      newPassword: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
      confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch('newPassword', 'confirmation') },
  );
  protected readonly enCours = signal(false);
  protected readonly error = signal<string | null>(null);

  protected valider(): void {
    const oldRequired = !this.obligatoire();
    this.formulaire.controls.oldPassword.setValidators(oldRequired ? Validators.required : null);
    this.formulaire.controls.oldPassword.updateValueAndValidity();
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { oldPassword, newPassword } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.error.set(null);
    this.auth.changeMyPassword(oldRequired ? oldPassword : null, newPassword).subscribe({
      next: (user) => void this.routeur.navigateByUrl(homeRoute(user)),
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.enCours.set(false);
      },
    });
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.routeur.navigateByUrl('/connexion'));
  }
}
