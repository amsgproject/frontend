import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { messageErreur } from '../../core/api/message-erreur';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { ChampMotDePasse } from './champ-mot-de-passe';
import { LONGUEUR_MIN_MOT_DE_PASSE, motsDePasseIdentiques } from './regles-mot-de-passe';

@Component({
  selector: 'app-reinitialiser-mot-de-passe-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, CadreAuth, ChampMotDePasse],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-cadre-auth titre="Nouveau mot de passe" sousTitre="Choisissez un mot de passe solide">
      @if (termine()) {
        <p role="status" class="rounded-lg bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800">
          Votre mot de passe a été modifié.
        </p>
        <a routerLink="/connexion" class="bouton-principal mt-4 w-full">Se connecter</a>
      } @else if (!jeton()) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700">
          Ce lien est incomplet ou invalide. Demandez un nouveau lien.
        </p>
        <a routerLink="/mot-de-passe-oublie" class="bouton-secondaire mt-4 w-full"
          >Demander un nouveau lien</a
        >
      } @else {
        <form [formGroup]="formulaire" (ngSubmit)="valider()" class="space-y-4" novalidate>
          @if (erreur()) {
            <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
              {{ erreur() }}
            </p>
          }
          <app-champ-mot-de-passe
            idChamp="nouveau"
            libelle="Nouveau mot de passe"
            autocompletion="new-password"
            [controle]="formulaire.controls.nouveau"
          />
          <p class="text-[11.5px]" [class]="assezLong() ? 'text-emerald-700' : 'text-[#6B7280]'">
            {{ longueurMin }} caractères minimum, sans votre nom ni votre e-mail.
          </p>
          <app-champ-mot-de-passe
            idChamp="confirmation"
            libelle="Confirmer le mot de passe"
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
export class ReinitialiserMotDePassePage implements OnInit {
  private readonly auth = inject(ServiceAuthentification);
  private readonly route = inject(ActivatedRoute);
  private readonly routeur = inject(Router);

  protected readonly longueurMin = LONGUEUR_MIN_MOT_DE_PASSE;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group(
    {
      nouveau: ['', [Validators.required, Validators.minLength(LONGUEUR_MIN_MOT_DE_PASSE)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques('nouveau', 'confirmation') },
  );
  protected readonly jeton = signal<string | null>(null);
  protected readonly enCours = signal(false);
  protected readonly termine = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected assezLong(): boolean {
    return this.formulaire.controls.nouveau.value.length >= LONGUEUR_MIN_MOT_DE_PASSE;
  }

  ngOnInit(): void {
    // Le jeton est dans le fragment (#jeton=...) : il n'est jamais envoyé au serveur web.
    const fragment = this.route.snapshot.fragment ?? '';
    this.jeton.set(new URLSearchParams(fragment).get('jeton'));
    // Il quitte l'URL pour ne pas rester dans l'historique du navigateur.
    void this.routeur.navigate([], { fragment: undefined, replaceUrl: true });
  }

  protected valider(): void {
    const jeton = this.jeton();
    if (this.formulaire.invalid || !jeton) {
      this.formulaire.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.reinitialiser(jeton, this.formulaire.getRawValue().nouveau).subscribe({
      next: () => this.termine.set(true),
      error: (e: unknown) => {
        this.erreur.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }
}
