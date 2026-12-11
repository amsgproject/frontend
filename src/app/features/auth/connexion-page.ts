import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api/message-erreur';
import { homeRoute } from '../../core/auth/accueil';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { PasswordField } from './champ-mot-de-passe';

@Component({
  selector: 'app-connexion-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth, PasswordField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth titre="Connexion" sousTitre="Accédez à votre espace Time Tracker">
      <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-4" novalidate>
        @if (error()) {
          <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
            {{ error() }}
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
          @if (invalid('email')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Saisissez votre adresse e-mail.</p>
          }
        </div>
        <div>
          <app-champ-mot-de-passe
            idChamp="password"
            label="Mot de passe"
            [controle]="formulaire.controls.password"
          />
          @if (invalid('password')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Saisissez votre mot de passe.</p>
          }
        </div>
        <div class="flex justify-end">
          <a
            routerLink="/mot-de-passe-oublie"
            class="text-[12px] font-medium text-[#F2551C] hover:underline"
            >Mot de passe oublié ?</a
          >
        </div>
        <button type="submit" class="bouton-principal w-full" [disabled]="enCours()">
          {{ enCours() ? 'Connexion…' : 'Se connecter' }}
        </button>
      </form>
    </app-cadre-auth>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthenticationService);
  private readonly routeur = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly enCours = signal(false);
  protected readonly error = signal<string | null>(null);

  protected invalid(lastName: 'email' | 'password'): boolean {
    const controle = this.formulaire.controls[lastName];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { email, password } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.error.set(null);
    this.auth.login(email.trim(), password).subscribe({
      next: (user) => {
        const retour = this.route.snapshot.queryParamMap.get('retour');
        const destination = user.mustChangePassword
          ? '/changer-mot-de-passe'
          : retour?.startsWith('/') && !retour.startsWith('//')
            ? retour
            : homeRoute(user);
        void this.routeur.navigateByUrl(destination);
      },
      error: (e: unknown) => {
        this.error.set(errorMessage(e));
        this.enCours.set(false);
      },
    });
  }
}
