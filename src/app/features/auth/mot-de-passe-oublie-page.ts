import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { messageErreur } from '../../core/api/message-erreur';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';

@Component({
  selector: 'app-mot-de-passe-oublie-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth
      titre="Mot de passe oublié"
      sousTitre="Nous vous envoyons un lien pour en choisir un nouveau"
    >
      @if (envoye()) {
        <p role="status" class="rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800">
          Si un compte existe pour cette adresse, un e-mail vient d'être envoyé. Le lien est valable
          30 minutes.
        </p>
      } @else {
        <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-4" novalidate>
          @if (erreur()) {
            <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
              {{ erreur() }}
            </p>
          }
          <div>
            <label for="email" class="mb-1 block text-[12px] font-medium text-[#374151]"
              >Adresse e-mail</label
            >
            <input
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
              class="champ"
            />
            @if (formulaire.controls.email.invalid && formulaire.controls.email.touched) {
              <p class="mt-1 text-[11.5px] text-rose-600">Saisissez une adresse e-mail valide.</p>
            }
          </div>
          <button type="submit" class="bouton-principal w-full" [disabled]="enCours()">
            {{ enCours() ? 'Envoi…' : 'Envoyer le lien' }}
          </button>
        </form>
      }
      <p class="mt-4 text-center text-[12px]">
        <a routerLink="/connexion" class="font-medium text-[#F2551C] hover:underline"
          >Retour à la connexion</a
        >
      </p>
    </app-cadre-auth>
  `,
})
export class MotDePasseOubliePage {
  private readonly auth = inject(ServiceAuthentification);

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly enCours = signal(false);
  protected readonly envoye = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.demanderReinitialisation(this.formulaire.getRawValue().email.trim()).subscribe({
      next: () => this.envoye.set(true),
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }
}
