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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { Modale } from '../../shared/components/modale/modale';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { DirectivePeut } from '../../core/auth/directive-peut';
import { SujetPermission } from '../../core/auth/service-permissions';
import { ActionsUtilisateur } from './actions-utilisateur';
import { FormulaireUtilisateur } from './formulaire-utilisateur';
import {
  FiltreUtilisateurs,
  PageUtilisateurs,
  Role,
  SaisieUtilisateur,
  ResultatEnvoiIdentifiants,
} from './utilisateurs.model';
import { UtilisateursService } from './utilisateurs.service';

type Dialogue =
  { type: 'creation' } | { type: 'identifiants'; resultat: ResultatEnvoiIdentifiants };

interface TextesProfil {
  titre: string;
  sousTitre: string;
  ajouter: string;
  creation: string;
  modification: string;
  pluriel: string;
  singulier: string;
  vide: string;
  videFiltre: string;
  aide: string;
  article: string;
}

const PROFILS: Partial<Record<Role, TextesProfil>> = {
  PROFESSEUR: {
    titre: 'Professeurs',
    sousTitre: 'Comptes et fiches des professeurs',
    ajouter: 'Ajouter un professeur',
    creation: 'Nouveau professeur',
    modification: 'Modifier le professeur',
    pluriel: 'professeurs',
    singulier: 'professeur',
    vide: 'Aucun professeur pour le moment',
    videFiltre: 'Aucun professeur ne correspond',
    aide: 'Ajoutez le premier avec « Ajouter un professeur ».',
    article: 'le professeur',
  },
  GESTIONNAIRE: {
    titre: 'Gestionnaires',
    sousTitre: 'Comptes des gestionnaires',
    ajouter: 'Ajouter un gestionnaire',
    creation: 'Nouveau gestionnaire',
    modification: 'Modifier le gestionnaire',
    pluriel: 'gestionnaires',
    singulier: 'gestionnaire',
    vide: 'Aucun gestionnaire pour le moment',
    videFiltre: 'Aucun gestionnaire ne correspond',
    aide: 'Ajoutez le premier avec « Ajouter un gestionnaire ».',
    article: 'le gestionnaire',
  },
};

const DELAI_RECHERCHE_MS = 300;
const TAILLE_PAGE = 20;

@Component({
  selector: 'app-utilisateurs-page',
  standalone: true,
  imports: [
    DirectivePeut,
    ActionsUtilisateur,
    DatePipe,
    RouterLink,
    UiIcon,
    Modale,
    FormulaireUtilisateur,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './utilisateurs-page.html',
})
export class UtilisateursPage implements OnInit {
  private readonly service = inject(UtilisateursService);
  private readonly destruction = inject(DestroyRef);
  private readonly recherche$ = new Subject<string>();

  /** Rôle géré par cet écran, fourni par la route (professeurs ou gestionnaires). */
  protected readonly role = inject(ActivatedRoute).snapshot.data['role'] as Role;
  protected readonly textes = PROFILS[this.role] as TextesProfil;
  protected readonly sujetCreation: SujetPermission =
    this.role === 'PROFESSEUR' ? 'Professeur' : 'Utilisateur';

  protected readonly fuseau = FUSEAU_ECOLE;

  protected readonly filtre = signal<FiltreUtilisateurs>({
    recherche: '',
    role: this.role,
    actif: '',
    page: 1,
    taillePage: TAILLE_PAGE,
  });
  protected readonly donnees = signal<PageUtilisateurs | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly dialogue = signal<Dialogue | null>(null);
  protected readonly operationEnCours = signal(false);

  protected readonly erreurDialogue = signal<string | null>(null);

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil((this.donnees()?.total ?? 0) / this.filtre().taillePage)),
  );
  protected readonly aucunResultat = computed(
    () => !this.chargement() && !this.erreur() && this.donnees()?.elements.length === 0,
  );
  protected readonly filtreActif = computed(() => {
    const filtre = this.filtre();
    return !!(filtre.recherche || filtre.actif);
  });

  ngOnInit(): void {
    this.recherche$
      .pipe(
        debounceTime(DELAI_RECHERCHE_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destruction),
      )
      .subscribe((recherche) => this.modifierFiltre({ recherche }));
    this.charger();
  }

  protected saisirRecherche(valeur: string): void {
    this.recherche$.next(valeur);
  }

  protected modifierFiltre(modification: Partial<FiltreUtilisateurs>): void {
    this.filtre.update((filtre) => ({ ...filtre, page: 1, ...modification }));
    this.charger();
  }

  protected changerPage(page: number): void {
    this.filtre.update((filtre) => ({ ...filtre, page }));
    this.charger();
  }

  protected charger(): void {
    this.chargement.set(true);
    this.erreur.set(null);
    this.service
      .lister(this.filtre())
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (page) => {
          this.donnees.set(page);
          this.chargement.set(false);
        },
        error: (e: ErreurApi) => {
          this.erreur.set(e.message);
          this.chargement.set(false);
        },
      });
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
    const dialogue = this.dialogue();
    if (dialogue?.type === 'creation') {
      this.executer(this.service.creer(saisie), (resultat) => {
        this.ouvrir({ type: 'identifiants', resultat });
        this.charger();
      });
    }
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
