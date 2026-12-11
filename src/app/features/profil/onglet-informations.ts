import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { errorMessage } from '../../core/api/message-erreur';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { PasswordField } from '../auth/champ-mot-de-passe';
import { MyProfile } from './profil.model';

/** Modification du prénom, du nom et de l'adresse e-mail. */
@Component({
  selector: 'app-onglet-informations',
  standalone: true,
  imports: [ReactiveFormsModule, PasswordField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="formulaire" (ngSubmit)="valider()" class="max-w-xl space-y-4" novalidate>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="profil-prenom" class="mb-1 block text-[12px] font-medium text-[#374151]"
            >Prénom</label
          >
          <input
            id="profil-prenom"
            formControlName="firstName"
            autocomplete="given-name"
            class="champ"
          />
          @if (invalid('firstName')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
        <div>
          <label for="profil-nom" class="mb-1 block text-[12px] font-medium text-[#374151]"
            >Nom</label
          >
          <input
            id="profil-nom"
            formControlName="lastName"
            autocomplete="family-name"
            class="champ"
          />
          @if (invalid('lastName')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
      </div>

      <div>
        <label for="profil-email" class="mb-1 block text-[12px] font-medium text-[#374151]"
          >Adresse e-mail</label
        >
        <input
          id="profil-email"
          type="email"
          formControlName="email"
          autocomplete="email"
          class="champ"
        />
        @if (invalid('email')) {
          <p class="mt-1 text-[11.5px] text-rose-600">Saisissez une adresse e-mail valide.</p>
        }
      </div>

      @if (emailChanged()) {
        <div class="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
          <p class="mb-2 text-[12px] text-amber-800">
            Pour changer d'adresse e-mail, confirmez avec votre mot de passe actuel. Une alerte sera
            envoyée à l'ancienne adresse.
          </p>
          <app-champ-mot-de-passe
            idChamp="profil-confirmation"
            label="Mot de passe actuel"
            [controle]="formulaire.controls.currentPassword"
          />
        </div>
      }

      @if (error(); as message) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
          {{ message }}
        </p>
      }
      @if (succes()) {
        <p role="status" class="rounded-lg bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-700">
          Votre profil a été mis à jour.
        </p>
      }

      <div class="flex items-center gap-2 pt-1">
        <button type="submit" class="bouton-principal" [disabled]="enCours() || !updated()">
          {{ enCours() ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
        @if (updated()) {
          <button type="button" class="bouton-secondaire" (click)="reset()">Annuler</button>
        }
      </div>
    </form>
  `,
})
export class OngletInformations implements OnInit {
  private readonly auth = inject(AuthenticationService);

  readonly profile = input.required<MyProfile>();
  /** Émis après un enregistrement réussi pour que la page recharge l'en-tête. */
  readonly enregistre = output<void>();

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    currentPassword: [''],
  });
  protected readonly enCours = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly succes = signal(false);
  protected readonly emailChanged = signal(false);
  protected readonly updated = signal(false);

  constructor() {
    this.formulaire.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const { firstName, lastName, email } = this.formulaire.getRawValue();
      const base = this.profile();
      this.emailChanged.set(email.trim().toLowerCase() !== base.email);
      this.updated.set(
        firstName.trim() !== base.firstName ||
          lastName.trim() !== base.lastName ||
          this.emailChanged(),
      );
    });
  }

  ngOnInit(): void {
    this.reset();
  }

  protected reset(): void {
    const { firstName, lastName, email } = this.profile();
    this.formulaire.reset({ firstName, lastName, email, currentPassword: '' });
    this.error.set(null);
  }

  protected invalid(champ: 'firstName' | 'lastName' | 'email'): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected valider(): void {
    const { firstName, lastName, email, currentPassword } = this.formulaire.getRawValue();
    const requiresPassword = this.emailChanged();
    this.formulaire.controls.currentPassword.setValidators(
      requiresPassword ? Validators.required : null,
    );
    this.formulaire.controls.currentPassword.updateValueAndValidity({ emitEvent: false });
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.error.set(null);
    this.succes.set(false);
    this.auth
      .updateMyProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        ...(requiresPassword && { currentPassword }),
      })
      .subscribe({
        next: () => {
          this.enCours.set(false);
          this.succes.set(true);
          this.enregistre.emit();
        },
        error: (e: unknown) => {
          this.error.set(errorMessage(e));
          this.enCours.set(false);
        },
      });
  }
}
