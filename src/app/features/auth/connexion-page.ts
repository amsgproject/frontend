import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { messageErreur } from '../../core/api/message-erreur';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { ChampMotDePasse } from './champ-mot-de-passe';

@Component({
  selector: 'app-connexion-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth, ChampMotDePasse],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth titre="Connexion" sousTitre="Accédez à votre espace Time Tracker">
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
          @if (invalide('email')) {
            <p class="mt-1 text-[11.5px] text-rose-600">Saisissez votre adresse e-mail.</p>
          }
        </div>
        <div>
          <app-champ-mot-de-passe
            idChamp="motDePasse"
            libelle="Mot de passe"
            [controle]="formulaire.controls.motDePasse"
          />
          @if (invalide('motDePasse')) {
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
export class ConnexionPage {
  private readonly auth = inject(ServiceAuthentification);
  private readonly routeur = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', Validators.required],
  });
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected invalide(nom: 'email' | 'motDePasse'): boolean {
    const controle = this.formulaire.controls[nom];
    return controle.invalid && (controle.touched || controle.dirty);
  }

  protected valider(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { email, motDePasse } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.connexion(email.trim(), motDePasse).subscribe({
      next: (utilisateur) => {
        const retour = this.route.snapshot.queryParamMap.get('retour');
        const destination = utilisateur.doitChangerMotDePasse
          ? '/changer-mot-de-passe'
          : retour?.startsWith('/') && !retour.startsWith('//')
            ? retour
            : '/dashboard';
        void this.routeur.navigateByUrl(destination);
      },
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }
}
