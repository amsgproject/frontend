import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ErreurApi } from '../../core/api/client-graphql';
import { messageErreur } from '../../core/api/message-erreur';
import { CadreAuth } from '../../shared/components/cadre-auth/cadre-auth';
import { AppareilBorneService } from './appareil-borne.service';
import {
  DELAI_NOUVELLE_TENTATIVE_MS,
  LONGUEUR_CODE_APPAIRAGE,
  MARGE_ROTATION_MS,
  MOTIF_CODE_APPAIRAGE,
  QrBorne,
} from './borne.model';
import { GenerateurQr } from './generateur-qr';

type Etat = 'verification' | 'saisie' | 'affichage';

const MESSAGE_SESSION_PERDUE =
  "Cette borne n'est plus autorisée (session expirée ou borne révoquée). Saisissez un nouveau code.";

/**
 * Page publique de la borne (`/borne`). Sans cookie valide, elle demande le code d'appairage ;
 * ensuite elle n'affiche que le QR, renouvelé à chaque rotation annoncée par le serveur.
 * Toute perte de session (expiration, révocation) ramène à la saisie du code.
 */
@Component({
  selector: 'app-borne-page',
  standalone: true,
  imports: [ReactiveFormsModule, CadreAuth],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (etat()) {
      @case ('verification') {
        <div class="flex min-h-screen items-center justify-center bg-[#F9FAFB] px-4">
          <p class="text-[13px] text-[#6B7280]" role="status">
            {{ message() ?? 'Connexion à la borne…' }}
          </p>
        </div>
      }
      @case ('saisie') {
        <app-cadre-auth titre="Borne de pointage" sousTitre="Saisissez le code d'appairage">
          <form [formGroup]="formulaire" (ngSubmit)="appairer()" class="space-y-4" novalidate>
            @if (message()) {
              <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
                {{ message() }}
              </p>
            }
            <div>
              <label for="code" class="mb-1 block text-[12px] font-medium text-[#374151]"
                >Code d'appairage</label
              >
              <input
                id="code"
                formControlName="code"
                autocomplete="off"
                autocapitalize="none"
                spellcheck="false"
                [attr.maxlength]="longueurCode"
                class="champ h-12 text-center font-mono text-[20px] tracking-[0.3em]"
              />
              <p class="mt-1 text-[11.5px] text-[#6B7280]">
                {{ longueurCode }} caractères, fournis par l'administrateur.
              </p>
            </div>
            <button type="submit" class="bouton-principal w-full" [disabled]="enCours()">
              {{ enCours() ? 'Appairage…' : 'Activer la borne' }}
            </button>
          </form>
        </app-cadre-auth>
      }
      @case ('affichage') {
        <main
          class="flex min-h-screen flex-col items-center justify-center bg-[#F9FAFB] px-6 py-8 text-center"
        >
          @if (qr(); as courant) {
            <h1 class="text-[26px] font-semibold text-[#111827]">{{ courant.nomBorne }}</h1>
            @if (courant.emplacementBorne) {
              <p class="mt-1 text-[15px] text-[#6B7280]">{{ courant.emplacementBorne }}</p>
            }
            <div
              class="mt-6 rounded-3xl border border-[#ECEEF2] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              @if (image() && !horsLigne()) {
                <img
                  [src]="image()"
                  alt="QR de pointage à scanner avec votre téléphone"
                  class="block h-[min(70vw,60vh)] w-[min(70vw,60vh)]"
                />
              } @else {
                <div
                  class="flex h-[min(70vw,60vh)] w-[min(70vw,60vh)] items-center justify-center text-[14px] text-[#6B7280]"
                  role="status"
                >
                  {{ horsLigne() ? 'Connexion perdue, nouvelle tentative…' : 'Chargement…' }}
                </div>
              }
            </div>
            <p class="mt-5 text-[15px] font-medium text-[#374151]">
              Scannez ce QR avec votre téléphone pour pointer
            </p>
            <div
              class="mt-3 h-1.5 w-[min(70vw,60vh)] overflow-hidden rounded-full bg-[#ECEEF2]"
              aria-hidden="true"
            >
              <div
                class="h-full rounded-full bg-gradient-to-r from-[#FF7838] to-[#F2551C]"
                [style.width.%]="progression()"
              ></div>
            </div>
            <p class="mt-2 text-[12px] text-[#9CA3AF]">
              Le QR change toutes les {{ courant.rotationSecondes }} secondes
            </p>
          }
        </main>
      }
    }
  `,
})
export class BornePage implements OnInit {
  private readonly appareil = inject(AppareilBorneService);
  private readonly generateur = inject(GenerateurQr);

  protected readonly longueurCode = LONGUEUR_CODE_APPAIRAGE;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(MOTIF_CODE_APPAIRAGE)]],
  });

  protected readonly etat = signal<Etat>('verification');
  protected readonly message = signal<string | null>(null);
  protected readonly enCours = signal(false);
  protected readonly qr = signal<QrBorne | null>(null);
  protected readonly image = signal<string | null>(null);
  protected readonly horsLigne = signal(false);
  protected readonly progression = signal(100);

  private minuterieQr?: ReturnType<typeof setTimeout>;
  private minuterieBarre?: ReturnType<typeof setInterval>;
  private finRotation = 0;
  private detruit = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.detruit = true;
      this.arreterMinuteries();
    });
  }

  ngOnInit(): void {
    this.demanderQr();
  }

  protected appairer(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.message.set(`Le code comporte ${LONGUEUR_CODE_APPAIRAGE} lettres ou chiffres.`);
      return;
    }
    this.enCours.set(true);
    this.message.set(null);
    this.appareil.appairer(this.formulaire.getRawValue().code.trim()).subscribe({
      next: () => {
        this.enCours.set(false);
        this.formulaire.reset();
        this.demanderQr();
      },
      error: (e: unknown) => {
        this.message.set(messageErreur(e));
        this.enCours.set(false);
      },
    });
  }

  private demanderQr(): void {
    this.appareil.lireQr().subscribe({
      next: (qr) => void this.afficher(qr),
      error: (e: unknown) => this.gererErreurQr(e),
    });
  }

  private async afficher(qr: QrBorne): Promise<void> {
    this.arreterMinuteries();
    const debut = Date.now();
    this.finRotation = debut + qr.expireDansMs;
    const image = await this.generateur.genererImage(qr.contenu);
    if (this.detruit) return;

    this.qr.set(qr);
    this.image.set(image);
    this.horsLigne.set(false);
    this.message.set(null);
    this.etat.set('affichage');

    const dureeTotale = qr.rotationSecondes * 1000;
    this.progression.set(this.partRestante(dureeTotale));
    this.minuterieBarre = setInterval(
      () => this.progression.set(this.partRestante(dureeTotale)),
      250,
    );
    this.minuterieQr = setTimeout(
      () => this.demanderQr(),
      Math.max(0, this.finRotation - Date.now()) + MARGE_ROTATION_MS,
    );
  }

  private gererErreurQr(erreur: unknown): void {
    if (erreur instanceof ErreurApi && erreur.code === 'SESSION_BORNE_INVALIDE') {
      this.revenirALaSaisie(this.qr() ? MESSAGE_SESSION_PERDUE : null);
      return;
    }
    if (this.etat() === 'verification') {
      this.message.set('Connexion impossible, nouvelle tentative…');
    } else if (Date.now() >= this.finRotation) {
      this.horsLigne.set(true);
    }
    this.minuterieQr = setTimeout(() => this.demanderQr(), DELAI_NOUVELLE_TENTATIVE_MS);
  }

  private revenirALaSaisie(message: string | null): void {
    this.arreterMinuteries();
    this.qr.set(null);
    this.image.set(null);
    this.horsLigne.set(false);
    this.message.set(message);
    this.etat.set('saisie');
  }

  private partRestante(dureeTotale: number): number {
    const restant = Math.max(0, this.finRotation - Date.now());
    return Math.min(100, Math.round((restant / dureeTotale) * 100));
  }

  private arreterMinuteries(): void {
    clearTimeout(this.minuterieQr);
    clearInterval(this.minuterieBarre);
  }
}
