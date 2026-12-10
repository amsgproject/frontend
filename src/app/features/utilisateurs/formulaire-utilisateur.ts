import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FicheProfesseur, ROLES, Role, SaisieUtilisateur, Utilisateur } from './utilisateurs.model';

@Component({
  selector: 'app-formulaire-utilisateur',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-3.5" novalidate>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label for="prenom" class="mb-1 block text-[12px] font-medium text-[#374151]"
            >Prénom</label
          >
          <input id="prenom" formControlName="prenom" autocomplete="off" class="champ" />
          @if (invalide('prenom')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
        <div>
          <label for="nom" class="mb-1 block text-[12px] font-medium text-[#374151]">Nom</label>
          <input id="nom" formControlName="nom" autocomplete="off" class="champ" />
          @if (invalide('nom')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
      </div>

      <div>
        <label for="email" class="mb-1 block text-[12px] font-medium text-[#374151]"
          >Adresse e-mail</label
        >
        <input id="email" type="email" formControlName="email" autocomplete="off" class="champ" />
        @if (invalide('email')) {
          <p class="mt-1 text-[11.5px] text-rose-600">Saisissez une adresse e-mail valide.</p>
        }
      </div>

      @if (!roleFixe()) {
        <div>
          <label for="role" class="mb-1 block text-[12px] font-medium text-[#374151]">Rôle</label>
          <select id="role" formControlName="role" class="champ">
            @for (role of roles; track role.valeur) {
              <option [value]="role.valeur">{{ role.libelle }}</option>
            }
          </select>
        </div>
      }

      @if (estProfesseur() && (!utilisateur() || fiche())) {
        <div class="rounded-xl border border-[#ECEEF2] bg-[#FAFAFB] p-3">
          <div>
            <label for="telephone" class="mb-1 block text-[12px] font-medium text-[#374151]"
              >Téléphone</label
            >
            <input id="telephone" formControlName="telephone" autocomplete="off" class="champ" />
            @if (invalide('telephone')) {
              <p class="mt-1 text-[11.5px] text-rose-600">Numéro invalide (8 à 15 chiffres).</p>
            }
          </div>
        </div>
      }

      @if (erreur()) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
          {{ erreur() }}
        </p>
      }

      <div class="flex justify-end gap-2 pt-1">
        <button type="button" class="bouton-secondaire" (click)="annuler.emit()">Annuler</button>
        <button type="submit" class="bouton-principal" [disabled]="enCours()">
          {{ utilisateur() ? 'Enregistrer' : 'Créer le compte' }}
        </button>
      </div>
    </form>
  `,
})
export class FormulaireUtilisateur implements OnInit {
  readonly utilisateur = input<Utilisateur | null>(null);
  readonly fiche = input<FicheProfesseur | null>(null);
  readonly roleFixe = input<Role | null>(null);
  readonly enCours = input(false);
  readonly erreur = input<string | null>(null);
  readonly enregistrer = output<SaisieUtilisateur>();
  readonly annuler = output<void>();

  protected readonly roles = ROLES;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    prenom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['PROFESSEUR' as Role],
    telephone: ['', Validators.pattern(/^\+?[\d\s.()-]{8,20}$|^$/)],
  });

  ngOnInit(): void {
    const existant = this.utilisateur();
    if (existant) this.formulaire.patchValue(existant);
    const fiche = this.fiche();
    if (fiche) {
      this.formulaire.patchValue({ telephone: fiche.telephone ?? '' });
    }
    const roleFixe = this.roleFixe();
    if (roleFixe) this.formulaire.controls.role.setValue(roleFixe);
  }

  protected estProfesseur(): boolean {
    return this.formulaire.controls.role.value === 'PROFESSEUR';
  }

  protected invalide(champ: keyof typeof this.formulaire.controls): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { prenom, nom, email, role, telephone } = this.formulaire.getRawValue();
    const saisie: SaisieUtilisateur = {
      prenom: prenom.trim(),
      nom: nom.trim(),
      email: email.trim(),
      role,
    };
    const avecFiche = role === 'PROFESSEUR' && (!this.utilisateur() || this.fiche());
    if (avecFiche && telephone.trim()) {
      saisie.professeur = { telephone: telephone.trim() };
    }
    this.enregistrer.emit(saisie);
  }
}
