import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api/message-erreur';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { PasswordField } from './champ-mot-de-passe';
import { MIN_PASSWORD_LENGTH, passwordsMatch } from './regles-mot-de-passe';

@Component({
  selector: 'app-reinitialiser-mot-de-passe-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth, PasswordField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth titre="Nouveau mot de passe" sousTitre="Choisissez un mot de passe solide">
      @if (termine()) {
        <p role="status" class="rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800">
          Votre mot de passe a été modifié.
        </p>
        <a routerLink="/connexion" class="bouton-principal mt-4 w-full">Se connecter</a>
      } @else if (!token()) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700">
          Ce lien est incomplet ou invalide. Demandez un nouveau lien.
        </p>
        <a routerLink="/mot-de-passe-oublie" class="bouton-secondaire mt-4 w-full"
          >Demander un nouveau lien</a
        >
      } @else {
        <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-4" novalidate>
          @if (error()) {
            <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
              {{ error() }}
            </p>
          }
          <app-champ-mot-de-passe
            idChamp="newPassword"
            label="Nouveau mot de passe"
            autocompletion="new-password"
            [controle]="formulaire.controls.newPassword"
          />
          <p class="text-[11.5px]" [class]="assezLong() ? 'text-emerald-700' : 'text-[#6B7280]'">
            {{ minLength }} caractères minimum, sans votre nom ni votre e-mail.
          </p>
          <app-champ-mot-de-passe
            idChamp="confirmation"
            label="Confirmer le mot de passe"
            autocompletion="new-password"
            [controle]="formulaire.controls.confirmation"
          />
          @if (formulaire.hasError('different') && formulaire.controls.confirmation.touched) {
            <p class="text-[11.5px] text-rose-600">Les deux mots de passe ne correspondent pas.</p>
          }
          <button type="submit" class="bouton-principal w-full" [disabled]="enCours()">
            {{ enCours() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
        </form>
      }
    </app-cadre-auth>
  `,
})
export class ResetPasswordPage implements OnInit {
  private readonly auth = inject(AuthenticationService);
  private readonly route = inject(ActivatedRoute);
  private readonly routeur = inject(Router);

  protected readonly minLength = MIN_PASSWORD_LENGTH;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)]],
      confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch('newPassword', 'confirmation') },
  );
  protected readonly token = signal<string | null>(null);
  protected readonly enCours = signal(false);
  protected readonly termine = signal(false);
  protected readonly error = signal<string | null>(null);

  protected assezLong(): boolean {
    return this.formulaire.controls.newPassword.value.length >= MIN_PASSWORD_LENGTH;
  }

  ngOnInit(): void {
    // Le jeton est dans le fragment (#jeton=...) : il n'est jamais envoyé au serveur web.
    const fragment = this.route.snapshot.fragment ?? '';
    this.token.set(new URLSearchParams(fragment).get('jeton'));
    // Il quitte l'URL pour ne pas rester dans l'historique du navigateur.
    void this.routeur.navigate([], { fragment: undefined, replaceUrl: true });
  }

  protected valider(): void {
    const token = this.token();
    if (this.formulaire.invalid || !token) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.error.set(null);
    this.auth.reset(token, this.formulaire.getRawValue().newPassword).subscribe({
      next: () => this.termine.set(true),
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.enCours.set(false);
      },
    });
  }
}
