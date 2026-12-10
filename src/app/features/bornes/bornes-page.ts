import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { Modale } from '../../shared/components/modale/modale';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { Borne, LIBELLES_STATUT, StatutBorne, TAILLE_PAGE_BORNES } from './bornes.model';
import { BornesService } from './bornes.service';

type ActionConfirmable = 'regenerer' | 'revoquer' | 'supprimer';

type Dialogue =
  { type: 'creation' } | { type: 'confirmation'; action: ActionConfirmable; borne: Borne };

const TEXTES_CONFIRMATION: Record<
  ActionConfirmable,
  { titre: string; bouton: string; message: (b: Borne) => string; danger: boolean }
> = {
  regenerer: {
    titre: "Nouveau code d'appairage",
    bouton: 'Générer un code',
    message: (b) =>
      `Un nouveau code sera généré pour « ${b.nom} ». L'appareil actuel, s'il y en a un, perdra son accès immédiatement.`,
    danger: false,
  },
  revoquer: {
    titre: 'Révoquer la borne',
    bouton: 'Révoquer',
    message: (b) =>
      `« ${b.nom} » cessera de fonctionner immédiatement. Cette action est définitive pour cette borne.`,
    danger: true,
  },
  supprimer: {
    titre: 'Supprimer la borne',
    bouton: 'Supprimer',
    message: (b) => `« ${b.nom} » sera révoquée et n'apparaîtra plus dans la liste.`,
    danger: true,
  },
};

@Component({
  selector: 'app-bornes-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, UiIcon, Modale],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bornes-page.html',
})
export class BornesPage implements OnInit {
  private readonly service = inject(BornesService);
  private readonly destruction = inject(DestroyRef);

  protected readonly fuseau = FUSEAU_ECOLE;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    emplacement: ['', Validators.maxLength(120)],
  });

  protected readonly bornes = signal<Borne[] | null>(null);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.total() / TAILLE_PAGE_BORNES)),
  );
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly dialogue = signal<Dialogue | null>(null);
  protected readonly operationEnCours = signal(false);
  protected readonly erreurDialogue = signal<string | null>(null);
  protected readonly codesVisibles = signal<ReadonlySet<string>>(new Set());
  protected readonly codeCopieId = signal<string | null>(null);

  ngOnInit(): void {
    this.charger();
  }

  protected charger(): void {
    this.chargement.set(true);
    this.erreur.set(null);
    this.service
      .lister(this.page(), TAILLE_PAGE_BORNES)
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (resultat) => {
          if (resultat.elements.length === 0 && this.page() > 1) {
            this.page.set(this.page() - 1);
            this.charger();
            return;
          }
          this.bornes.set(resultat.elements);
          this.total.set(resultat.total);
          this.chargement.set(false);
        },
        error: (e: ErreurApi) => {
          this.erreur.set(e.message);
          this.chargement.set(false);
        },
      });
  }

  protected changerPage(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.totalPages()));
    this.charger();
  }

  protected ouvrir(dialogue: Dialogue): void {
    this.erreurDialogue.set(null);
    this.dialogue.set(dialogue);
  }

  protected fermer(): void {
    this.dialogue.set(null);
    this.erreurDialogue.set(null);
    this.formulaire.reset();
  }

  protected textesConfirmation(action: ActionConfirmable) {
    return TEXTES_CONFIRMATION[action];
  }

  protected libelleStatut(statut: StatutBorne): string {
    return LIBELLES_STATUT[statut];
  }

  protected classeStatut(borne: Borne): string {
    if (borne.statut === 'REVOQUEE') return 'bg-rose-50 text-rose-600';
    if (borne.statut === 'EN_ATTENTE') return 'bg-amber-50 text-amber-700';
    return borne.enLigne ? 'bg-emerald-50 text-emerald-700' : 'bg-[#F3F4F6] text-[#6B7280]';
  }

  protected texteStatut(borne: Borne): string {
    if (borne.statut === 'ACTIVE') return borne.enLigne ? 'En ligne' : 'Hors ligne';
    return this.libelleStatut(borne.statut);
  }

  protected creer(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { nom, emplacement } = this.formulaire.getRawValue();
    this.executer(
      this.service.creer({
        nom: nom.trim(),
        ...(emplacement.trim() && { emplacement: emplacement.trim() }),
      }),
      () => {
        this.formulaire.reset();
        this.fermer();
        this.charger();
      },
    );
  }

  protected executerAction(): void {
    const dialogue = this.dialogue();
    if (dialogue?.type !== 'confirmation') return;
    const { action, borne } = dialogue;

    if (action === 'regenerer') {
      this.executer(this.service.regenererCode(borne.id), () => {
        this.fermer();
        this.charger();
      });
      return;
    }
    const operation: Observable<unknown> =
      action === 'revoquer' ? this.service.revoquer(borne.id) : this.service.supprimer(borne.id);
    this.executer(operation, () => {
      this.fermer();
      this.charger();
    });
  }

  protected basculerCodeBorne(id: string): void {
    this.codesVisibles.update((ids) => {
      const suivants = new Set(ids);
      if (!suivants.delete(id)) suivants.add(id);
      return suivants;
    });
  }

  protected async copierCodeBorne(borne: Borne): Promise<void> {
    if (!borne.codeAppairage) return;
    await navigator.clipboard.writeText(borne.codeAppairage);
    this.codeCopieId.set(borne.id);
  }

  protected champInvalide(champ: 'nom' | 'emplacement'): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || controle.dirty);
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
