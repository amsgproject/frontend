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
import { ServicePermissions, PermissionSubject } from '../../core/auth/service-permissions';
import { ApiError } from '../../core/api/client-graphql';
import { Modale } from '../../shared/components/modale/modale';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { UserForm } from './formulaire-utilisateur';
import { TeacherProfile, CredentialsDeliveryResult, UserInput, User } from './utilisateurs.model';
import { UsersService } from './utilisateurs.service';

type ActionConfirmable = 'deactivate' | 'reactivate' | 'delete' | 'reset';

type Dialogue =
  | { type: 'edition' }
  | { type: 'confirmation'; action: ActionConfirmable }
  | { type: 'identifiants'; result: CredentialsDeliveryResult };

const TEXTES_CONFIRMATION: Record<
  ActionConfirmable,
  { titre: string; bouton: string; message: (u: User) => string; danger: boolean }
> = {
  deactivate: {
    titre: 'Désactiver le compte',
    bouton: 'Désactiver',
    message: (u) =>
      `${u.firstName} ${u.lastName} ne pourra plus se connecter. Vous pourrez le réactiver à tout moment.`,
    danger: false,
  },
  reactivate: {
    titre: 'Réactiver le compte',
    bouton: 'Réactiver',
    message: (u) => `${u.firstName} ${u.lastName} pourra de nouveau se connecter.`,
    danger: false,
  },
  delete: {
    titre: 'Supprimer le compte',
    bouton: 'Supprimer',
    message: (u) =>
      `${u.firstName} ${u.lastName} n'apparaîtra plus dans la liste et ne pourra plus se connecter. Son historique est conservé.`,
    danger: true,
  },
  reset: {
    titre: 'Réinitialiser le mot de passe',
    bouton: 'Générer un mot de passe',
    message: (u) =>
      `Un nouveau mot de passe temporaire sera généré pour ${u.firstName} ${u.lastName}. L'ancien ne fonctionnera plus.`,
    danger: false,
  },
};

/** Boutons d'action sur un compte (modifier, mot de passe, activation, suppression) et leurs fenêtres. */
@Component({
  selector: 'app-actions-utilisateur',
  standalone: true,
  imports: [Modale, UiIcon, UserForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let u = user();
    <div class="flex flex-wrap items-center gap-1.5" [class.justify-end]="compact()">
      @if (canUpdate()) {
        <button
          type="button"
          [class]="compact() ? 'bouton-icone' : 'bouton-secondaire'"
          title="Modifier"
          [attr.aria-label]="'Modifier ' + u.firstName + ' ' + u.lastName"
          (click)="open({ type: 'edition' })"
        >
          <app-ui-icon name="pencil" [size]="15" />
          @if (!compact()) {
            Modifier
          }
        </button>
      }
      @if (canManage()) {
        <button
          type="button"
          [class]="compact() ? 'bouton-icone' : 'bouton-secondaire'"
          title="Réinitialiser le mot de passe"
          [attr.aria-label]="'Réinitialiser le mot de passe de ' + u.firstName + ' ' + u.lastName"
          (click)="open({ type: 'confirmation', action: 'reset' })"
        >
          <app-ui-icon name="key" [size]="15" />
          @if (!compact()) {
            Réinitialiser le mot de passe
          }
        </button>
        <button
          type="button"
          [class]="compact() ? 'bouton-icone' : 'bouton-secondaire'"
          [title]="u.active ? 'Désactiver' : 'Réactiver'"
          [attr.aria-label]="
            (u.active ? 'Désactiver ' : 'Réactiver ') + u.firstName + ' ' + u.lastName
          "
          (click)="open({ type: 'confirmation', action: u.active ? 'deactivate' : 'reactivate' })"
        >
          <app-ui-icon name="power" [size]="15" />
          @if (!compact()) {
            {{ u.active ? 'Désactiver' : 'Réactiver' }}
          }
        </button>
      }
      @if (canDelete()) {
        <button
          type="button"
          [class]="
            compact() ? 'bouton-icone hover:!text-rose-600' : 'bouton-secondaire !text-rose-600'
          "
          title="Supprimer"
          [attr.aria-label]="'Supprimer ' + u.firstName + ' ' + u.lastName"
          (click)="open({ type: 'confirmation', action: 'delete' })"
        >
          <app-ui-icon name="trash" [size]="15" />
          @if (!compact()) {
            Supprimer
          }
        </button>
      }
    </div>

    @if (dialogue(); as current) {
      @switch (current.type) {
        @case ('edition') {
          <app-modale [titre]="titreModification()" (fermer)="fermer()">
            <app-formulaire-utilisateur
              [roleFixe]="u.role"
              [user]="u"
              [profile]="profile()"
              [enCours]="operationEnCours()"
              [error]="dialogError()"
              (save)="save($event)"
              (annuler)="fermer()"
            />
          </app-modale>
        }
        @case ('confirmation') {
          <app-modale [titre]="textes(current.action).titre" (fermer)="fermer()">
            <p class="text-[13px] text-[#4B5563]">{{ textes(current.action).message(u) }}</p>
            @if (dialogError(); as message) {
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
                [class]="textes(current.action).danger ? 'bouton-danger' : 'bouton-principal'"
                [disabled]="operationEnCours()"
                (click)="confirmer(current.action)"
              >
                {{ textes(current.action).bouton }}
              </button>
            </div>
          </app-modale>
        }
        @case ('identifiants') {
          <app-modale titre="Identifiants" (fermer)="fermer()">
            @if (current.result.emailSent) {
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
export class UserActions {
  private readonly service = inject(UsersService);
  private readonly destruction = inject(DestroyRef);

  readonly user = input.required<User>();
  readonly titreModification = input("Modifier l'utilisateur");
  readonly compact = input(false);
  /** Fiche déjà chargée (page de détail) : elle rend le téléphone modifiable. */
  readonly profile = input<TeacherProfile | null>(null);

  private readonly permissions = inject(ServicePermissions);
  private readonly subject = computed<PermissionSubject>(() =>
    this.user().role === 'TEACHER' ? 'Professeur' : 'Utilisateur',
  );
  protected readonly canUpdate = computed(() => this.permissions.can('update', this.subject()));
  protected readonly canManage = computed(() => this.permissions.can('activer', this.subject()));
  protected readonly canDelete = computed(() => this.permissions.can('delete', this.subject()));

  /** Émis après toute modification réussie : le parent recharge ses données. */
  readonly updated = output<void>();
  /** Émis après une suppression réussie. */
  readonly deleted = output<void>();

  protected readonly dialogue = signal<Dialogue | null>(null);
  protected readonly operationEnCours = signal(false);
  protected readonly dialogError = signal<string | null>(null);

  protected textes(action: ActionConfirmable) {
    return TEXTES_CONFIRMATION[action];
  }

  protected open(dialogue: Dialogue): void {
    this.dialogError.set(null);
    this.dialogue.set(dialogue);
  }

  protected fermer(): void {
    this.dialogue.set(null);
    this.dialogError.set(null);
  }

  protected save(entry: UserInput): void {
    this.run(this.service.update(this.user().id, entry), () => {
      this.fermer();
      this.updated.emit();
    });
  }

  protected confirmer(action: ActionConfirmable): void {
    const id = this.user().id;

    if (action === 'reset') {
      this.run(this.service.resetPassword(id), (result) => {
        this.open({ type: 'identifiants', result });
        this.updated.emit();
      });
      return;
    }
    const operation: Observable<unknown> =
      action === 'delete'
        ? this.service.delete(id)
        : this.service.changeActivation(id, action === 'reactivate');
    this.run(operation, () => {
      this.fermer();
      if (action === 'delete') this.deleted.emit();
      else this.updated.emit();
    });
  }

  private run<T>(operation: Observable<T>, succes: (result: T) => void): void {
    this.operationEnCours.set(true);
    this.dialogError.set(null);
    operation.pipe(takeUntilDestroyed(this.destruction)).subscribe({
      next: (result) => {
        this.operationEnCours.set(false);
        succes(result);
      },
      error: (e: ApiError) => {
        this.operationEnCours.set(false);
        this.dialogError.set(e.message);
      },
    });
  }
}
