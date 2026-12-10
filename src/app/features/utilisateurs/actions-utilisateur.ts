import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { ServicePermissions, SujetPermission } from '../../core/auth/service-permissions';
import { ErreurApi } from '../../core/api/client-graphql';
import { Modale } from '../../shared/components/modale/modale';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { FormulaireUtilisateur } from './formulaire-utilisateur';
import {
  FicheProfesseur,
  ResultatEnvoiIdentifiants,
  SaisieUtilisateur,
  Utilisateur,
} from './utilisateurs.model';
import { UtilisateursService } from './utilisateurs.service';

type ActionConfirmable = 'desactiver' | 'reactiver' | 'supprimer' | 'reinitialiser';

type Dialogue =
  | { type: 'edition' }
  | { type: 'confirmation'; action: ActionConfirmable }
  | { type: 'identifiants'; resultat: ResultatEnvoiIdentifiants };

const TEXTES_CONFIRMATION: Record<
  ActionConfirmable,
  { titre: string; bouton: string; message: (u: Utilisateur) => string; danger: boolean }
> = {
  desactiver: {
    titre: 'Désactiver le compte',
    bouton: 'Désactiver',
    message: (u) =>
      `${u.prenom} ${u.nom} ne pourra plus se connecter. Vous pourrez le réactiver à tout moment.`,
    danger: false,
  },
  reactiver: {
    titre: 'Réactiver le compte',
    bouton: 'Réactiver',
    message: (u) => `${u.prenom} ${u.nom} pourra de nouveau se connecter.`,
    danger: false,
  },
  supprimer: {
    titre: 'Supprimer le compte',
    bouton: 'Supprimer',
    message: (u) =>
      `${u.prenom} ${u.nom} n'apparaîtra plus dans la liste et ne pourra plus se connecter. Son historique est conservé.`,
    danger: true,
  },
  reinitialiser: {
    titre: 'Réinitialiser le mot de passe',
    bouton: 'Générer un mot de passe',
    message: (u) =>
      `Un nouveau mot de passe temporaire sera généré pour ${u.prenom} ${u.nom}. L'ancien ne fonctionnera plus.`,
    danger: false,
  },
};

/** Boutons d'action sur un compte (modifier, mot de passe, activation, suppression) et leurs fenêtres. */
@Component({
  selector: 'app-actions-utilisateur',
  standalone: true,
  imports: [Modale, UiIcon, FormulaireUtilisateur],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let u = utilisateur();
    <div class="flex flex-wrap items-center gap-1.5" [class.justify-end]="compact()">
      @if (peutModifier()) {
        <button
          type="button"
          [class]="compact() ? 'bouton-icone' : 'bouton-secondaire'"
          title="Modifier"
          [attr.aria-label]="'Modifier ' + u.prenom + ' ' + u.nom"
          (click)="ouvrir({ type: 'edition' })"
        >
          <app-ui-icon name="pencil" [size]="15" />
          @if (!compact()) {
            Modifier
          }
        </button>
      }
      @if (peutGerer()) {
        <button
          type="button"
          [class]="compact() ? 'bouton-icone' : 'bouton-secondaire'"
          title="Réinitialiser le mot de passe"
          [attr.aria-label]="'Réinitialiser le mot de passe de ' + u.prenom + ' ' + u.nom"
          (click)="ouvrir({ type: 'confirmation', action: 'reinitialiser' })"
        >
          <app-ui-icon name="key" [size]="15" />
          @if (!compact()) {
            Réinitialiser le mot de passe
          }
        </button>
        <button
          type="button"
          [class]="compact() ? 'bouton-icone' : 'bouton-secondaire'"
          [title]="u.actif ? 'Désactiver' : 'Réactiver'"
          [attr.aria-label]="(u.actif ? 'Désactiver ' : 'Réactiver ') + u.prenom + ' ' + u.nom"
          (click)="ouvrir({ type: 'confirmation', action: u.actif ? 'desactiver' : 'reactiver' })"
        >
          <app-ui-icon name="power" [size]="15" />
          @if (!compact()) {
            {{ u.actif ? 'Désactiver' : 'Réactiver' }}
          }
        </button>
      }
      @if (peutSupprimer()) {
        <button
          type="button"
          [class]="
            compact() ? 'bouton-icone hover:!text-rose-600' : 'bouton-secondaire !text-rose-600'
          "
          title="Supprimer"
          [attr.aria-label]="'Supprimer ' + u.prenom + ' ' + u.nom"
          (click)="ouvrir({ type: 'confirmation', action: 'supprimer' })"
        >
          <app-ui-icon name="trash" [size]="15" />
          @if (!compact()) {
            Supprimer
          }
        </button>
      }
    </div>

    @if (dialogue(); as courant) {
      @switch (courant.type) {
        @case ('edition') {
          <app-modale [titre]="titreModification()" (fermer)="fermer()">
            <app-formulaire-utilisateur
              [roleFixe]="u.role"
              [utilisateur]="u"
              [fiche]="fiche()"
              [enCours]="operationEnCours()"
              [erreur]="erreurDialogue()"
              (enregistrer)="enregistrer($event)"
              (annuler)="fermer()"
            />
          </app-modale>
        }
        @case ('confirmation') {
          <app-modale [titre]="textes(courant.action).titre" (fermer)="fermer()">
            <p class="text-[13px] text-[#4B5563]">{{ textes(courant.action).message(u) }}</p>
            @if (erreurDialogue(); as message) {
              <p
                role="alert"
                class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700"
              >
                {{ message }}
              </p>
            }
            <div class="mt-5 flex justify-end gap-2">
              <button type="button" class="bouton-secondaire" (click)="fermer()">Annuler</button>
              <button
                type="button"
                [class]="textes(courant.action).danger ? 'bouton-danger' : 'bouton-principal'"
                [disabled]="operationEnCours()"
                (click)="confirmer(courant.action)"
              >
                {{ textes(courant.action).bouton }}
              </button>
            </div>
          </app-modale>
        }
        @case ('identifiants') {
          <app-modale titre="Identifiants" (fermer)="fermer()">
            @if (courant.resultat.courrielEnvoye) {
              <p class="text-[13px] text-[#4B5563]">
                Un e-mail contenant un mot de passe temporaire a été envoyé à
                <strong>{{ u.email }}</strong>. Il devra le changer à sa première connexion.
              </p>
            } @else {
              <p role="alert" class="rounded-lg bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">
                L'e-mail n'a pas pu être envoyé à {{ u.email }}. Utilisez « Réinitialiser le mot de
                passe » pour réessayer.
              </p>
            }
            <div class="mt-5 flex justify-end">
              <button type="button" class="bouton-principal" (click)="fermer()">Fermer</button>
            </div>
          </app-modale>
        }
      }
    }
  `,
})
export class ActionsUtilisateur {
  private readonly service = inject(UtilisateursService);
  private readonly destruction = inject(DestroyRef);

  readonly utilisateur = input.required<Utilisateur>();
  readonly titreModification = input("Modifier l'utilisateur");
  readonly compact = input(false);
  /** Fiche déjà chargée (page de détail) : elle rend le téléphone modifiable. */
  readonly fiche = input<FicheProfesseur | null>(null);

  private readonly permissions = inject(ServicePermissions);
  private readonly sujet = computed<SujetPermission>(() =>
    this.utilisateur().role === 'PROFESSEUR' ? 'Professeur' : 'Utilisateur',
  );
  protected readonly peutModifier = computed(() => this.permissions.peut('update', this.sujet()));
  protected readonly peutGerer = computed(() => this.permissions.peut('activer', this.sujet()));
  protected readonly peutSupprimer = computed(() => this.permissions.peut('delete', this.sujet()));

  /** Émis après toute modification réussie : le parent recharge ses données. */
  readonly modifie = output<void>();
  /** Émis après une suppression réussie. */
  readonly supprime = output<void>();

  protected readonly dialogue = signal<Dialogue | null>(null);
  protected readonly operationEnCours = signal(false);
  protected readonly erreurDialogue = signal<string | null>(null);

  protected textes(action: ActionConfirmable) {
    return TEXTES_CONFIRMATION[action];
  }

  protected ouvrir(dialogue: Dialogue): void {
    this.erreurDialogue.set(null);
    this.dialogue.set(dialogue);
  }

  protected fermer(): void {
    this.dialogue.set(null);
    this.erreurDialogue.set(null);
  }

  protected enregistrer(saisie: SaisieUtilisateur): void {
    this.executer(this.service.modifier(this.utilisateur().id, saisie), () => {
      this.fermer();
      this.modifie.emit();
    });
  }

  protected confirmer(action: ActionConfirmable): void {
    const id = this.utilisateur().id;

    if (action === 'reinitialiser') {
      this.executer(this.service.reinitialiserMotDePasse(id), (resultat) => {
        this.ouvrir({ type: 'identifiants', resultat });
        this.modifie.emit();
      });
      return;
    }
    const operation: Observable<unknown> =
      action === 'supprimer'
        ? this.service.supprimer(id)
        : this.service.changerActivation(id, action === 'reactiver');
    this.executer(operation, () => {
      this.fermer();
      if (action === 'supprimer') this.supprime.emit();
      else this.modifie.emit();
    });
  }

  private executer<T>(operation: Observable<T>, succes: (resultat: T) => void): void {
    this.operationEnCours.set(true);
    this.erreurDialogue.set(null);
    operation.pipe(takeUntilDestroyed(this.destruction)).subscribe({
      next: (resultat) => {
        this.operationEnCours.set(false);
        succes(resultat);
      },
      error: (e: ErreurApi) => {
        this.operationEnCours.set(false);
        this.erreurDialogue.set(e.message);
      },
    });
  }
}
