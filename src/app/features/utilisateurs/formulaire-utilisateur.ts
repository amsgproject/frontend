import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TeacherProfile, ROLES, Role, UserInput, User } from './utilisateurs.model';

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
          <input id="prenom" formControlName="firstName" autocomplete="off" class="champ" />
          @if (invalid('firstName')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
        <div>
          <label for="nom" class="mb-1 block text-[12px] font-medium text-[#374151]">Nom</label>
          <input id="nom" formControlName="lastName" autocomplete="off" class="champ" />
          @if (invalid('lastName')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Au moins 2 caractères.</p>
          }
        </div>
      </div>

      <div>
        <label for="email" class="mb-1 block text-[12px] font-medium text-[#374151]"
          >Adresse e-mail</label
        >
        <input id="email" type="email" formControlName="email" autocomplete="off" class="champ" />
        @if (invalid('email')) {
          <p class="mt-1 text-[11.5px] text-rose-600">Saisissez une adresse e-mail valide.</p>
        }
      </div>

      @if (!roleFixe()) {
        <div>
          <label for="role" class="mb-1 block text-[12px] font-medium text-[#374151]">Rôle</label>
          <select id="role" formControlName="role" class="champ">
            @for (role of roles; track role.value) {
              <option [value]="role.value">{{ role.label }}</option>
            }
          </select>
        </div>
      }

      @if (isTeacher() && (!user() || profile())) {
        <div class="rounded-xl border border-[#ECEEF2] bg-[#FAFAFB] p-3">
          <div>
            <label for="telephone" class="mb-1 block text-[12px] font-medium text-[#374151]"
              >Téléphone</label
            >
            <input id="telephone" formControlName="phone" autocomplete="off" class="champ" />
            @if (invalid('phone')) {
              <p class="mt-1 text-[11.5px] text-rose-600">Numéro invalide (8 à 15 chiffres).</p>
            }
          </div>
        </div>
      }

      @if (error()) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
          {{ error() }}
        </p>
      }

      <div class="flex justify-end gap-2 pt-1">
        <button type="button" class="bouton-secondaire" (click)="annuler.emit()">Annuler</button>
        <button type="submit" class="bouton-principal" [disabled]="enCours()">
          {{ user() ? 'Enregistrer' : 'Créer le compte' }}
        </button>
      </div>
    </form>
  `,
})
export class UserForm implements OnInit {
  readonly user = input<User | null>(null);
  readonly profile = input<TeacherProfile | null>(null);
  readonly roleFixe = input<Role | null>(null);
  readonly enCours = input(false);
  readonly error = input<string | null>(null);
  readonly save = output<UserInput>();
  readonly annuler = output<void>();

  protected readonly roles = ROLES;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['TEACHER' as Role],
    phone: ['', Validators.pattern(/^\+?[\d\s.()-]{8,20}$|^$/)],
  });

  ngOnInit(): void {
    const existing = this.user();
    if (existing) this.formulaire.patchValue(existing);
    const profile = this.profile();
    if (profile) {
      this.formulaire.patchValue({ phone: profile.phone ?? '' });
    }
    const roleFixe = this.roleFixe();
    if (roleFixe) this.formulaire.controls.role.setValue(roleFixe);
  }

  protected isTeacher(): boolean {
    return this.formulaire.controls.role.value === 'TEACHER';
  }

  protected invalid(champ: keyof typeof this.formulaire.controls): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { firstName, lastName, email, role, phone } = this.formulaire.getRawValue();
    const entry: UserInput = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      role,
    };
    const withProfile = role === 'TEACHER' && (!this.user() || this.profile());
    if (withProfile && phone.trim()) {
      entry.teacher = { phone: phone.trim() };
    }
    this.save.emit(entry);
  }
}
