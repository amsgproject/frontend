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
import { messageErreur } from '../../core/api/message-erreur';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { ChampMotDePasse } from '../auth/champ-mot-de-passe';
import { MonProfil } from './profil.model';

/** Modification du prénom, du nom et de l'adresse e-mail. */
@Component({
  selector: 'app-onglet-informations',
  standalone: true,
  imports: [ReactiveFormsModule, ChampMotDePasse],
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
            formControlName="prenom"
            autocomplete="given-name"
            class="champ"
          />
          @if (invalide('prenom')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
        <div>
          <label for="profil-nom" class="mb-1 block text-[12px] font-medium text-[#374151]"
            >Nom</label
          >
          <input id="profil-nom" formControlName="nom" autocomplete="family-name" class="champ" />
          @if (invalide('nom')) {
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
        @if (invalide('email')) {
          <p class="mt-1 text-[11.5px] text-rose-600">Saisissez une adresse e-mail valide.</p>
        }
      </div>

      @if (emailModifie()) {
        <div class="rounded-xl border border-amber-100 bg-amber-50/60 p-3">
          <p class="mb-2 text-[12px] text-amber-800">
            Pour changer d'adresse e-mail, confirmez avec votre mot de passe actuel. Une alerte sera
            envoyée à l'ancienne adresse.
          </p>
          <app-champ-mot-de-passe
            idChamp="profil-confirmation"
            libelle="Mot de passe actuel"
            [controle]="formulaire.controls.motDePasseActuel"
          />
        </div>
      }

      @if (erreur(); as message) {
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
        <button type="submit" class="bouton-principal" [disabled]="enCours() || !modifie()">
          {{ enCours() ? 'Enregistrement…' : 'Enregistrer' }}
        </button>
        @if (modifie()) {
          <button type="button" class="bouton-secondaire" (click)="reinitialiser()">Annuler</button>
        }
      </div>
    </form>
  `,
})
export class OngletInformations implements OnInit {
  private readonly auth = inject(ServiceAuthentification);

  readonly profil = input.required<MonProfil>();
  /** Émis après un enregistrement réussi pour que la page recharge l'en-tête. */
  readonly enregistre = output<void>();

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    prenom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    motDePasseActuel: [''],
  });
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly succes = signal(false);
  protected readonly emailModifie = signal(false);
  protected readonly modifie = signal(false);

  constructor() {
    this.formulaire.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const { prenom, nom, email } = this.formulaire.getRawValue();
      const base = this.profil();
      this.emailModifie.set(email.trim().toLowerCase() !== base.email);
      this.modifie.set(
        prenom.trim() !== base.prenom || nom.trim() !== base.nom || this.emailModifie(),
      );
    });
  }

  ngOnInit(): void {
    this.reinitialiser();
  }

  protected reinitialiser(): void {
    const { prenom, nom, email } = this.profil();
    this.formulaire.reset({ prenom, nom, email, motDePasseActuel: '' });
    this.erreur.set(null);
  }

  protected invalide(champ: 'prenom' | 'nom' | 'email'): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected valider(): void {
    const { prenom, nom, email, motDePasseActuel } = this.formulaire.getRawValue();
    const exigeMotDePasse = this.emailModifie();
    this.formulaire.controls.motDePasseActuel.setValidators(
      exigeMotDePasse ? Validators.required : null,
    );
    this.formulaire.controls.motDePasseActuel.updateValueAndValidity({ emitEvent: false });
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.succes.set(false);
    this.auth
      .modifierMonProfil({
        prenom: prenom.trim(),
        nom: nom.trim(),
        email: email.trim(),
        ...(exigeMotDePasse && { motDePasseActuel }),
      })
      .subscribe({
        next: () => {
          this.enCours.set(false);
          this.succes.set(true);
          this.enregistre.emit();
        },
        error: (e: unknown) => {
          this.erreur.set(messageErreur(e));
          this.enCours.set(false);
        },
      });
  }
}
