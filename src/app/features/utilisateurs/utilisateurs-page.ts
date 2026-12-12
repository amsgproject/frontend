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
import { ApiError } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { Modale } from '../../shared/components/modale/modale';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { CanDirective } from '../../core/auth/directive-peut';
import { PermissionSubject } from '../../core/auth/service-permissions';
import { UserActions } from './actions-utilisateur';
import { UserForm } from './formulaire-utilisateur';
import {
  UserFilter,
  UsersPageData,
  Role,
  UserInput,
  CredentialsDeliveryResult,
} from './utilisateurs.model';
import { UsersService } from './utilisateurs.service';

type Dialogue = { type: 'creation' } | { type: 'identifiants'; result: CredentialsDeliveryResult };

interface ProfileTexts {
  titre: string;
  sousTitre: string;
  ajouter: string;
  creation: string;
  modification: string;
  pluriel: string;
  singulier: string;
  vide: string;
  clearFilter: string;
  aide: string;
  article: string;
}

const PROFILS: Partial<Record<Role, ProfileTexts>> = {
  TEACHER: {
    titre: 'Professeurs',
    sousTitre: 'Comptes et fiches des professeurs',
    ajouter: 'Ajouter un professeur',
    creation: 'Nouveau professeur',
    modification: 'Modifier le professeur',
    pluriel: 'professeurs',
    singulier: 'teacher',
    vide: 'Aucun professeur pour le moment',
    clearFilter: 'Aucun professeur ne correspond',
    aide: 'Ajoutez le premier avec « Ajouter un professeur ».',
    article: 'le professeur',
  },
  MANAGER: {
    titre: 'Gestionnaires',
    sousTitre: 'Comptes des gestionnaires',
    ajouter: 'Ajouter un gestionnaire',
    creation: 'Nouveau gestionnaire',
    modification: 'Modifier le gestionnaire',
    pluriel: 'gestionnaires',
    singulier: 'gestionnaire',
    vide: 'Aucun gestionnaire pour le moment',
    clearFilter: 'Aucun gestionnaire ne correspond',
    aide: 'Ajoutez le premier avec « Ajouter un gestionnaire ».',
    article: 'le gestionnaire',
  },
};

const SEARCH_DELAY_MS = 300;
const PAGE_SIZE = 20;

@Component({
  selector: 'app-utilisateurs-page',
  standalone: true,
  imports: [CanDirective, UserActions, DatePipe, RouterLink, UiIcon, Modale, UserForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './utilisateurs-page.html',
})
export class UsersPage implements OnInit {
  private readonly service = inject(UsersService);
  private readonly destruction = inject(DestroyRef);
  private readonly recherche$ = new Subject<string>();

  /** Rôle géré par cet écran, fourni par la route (professeurs ou gestionnaires). */
  protected readonly role = inject(ActivatedRoute).snapshot.data['role'] as Role;
  protected readonly textes = PROFILS[this.role] as ProfileTexts;
  protected readonly creationSubject: PermissionSubject =
    this.role === 'TEACHER' ? 'Professeur' : 'Utilisateur';

  protected readonly fuseau = FUSEAU_ECOLE;

  protected readonly filter = signal<UserFilter>({
    search: '',
    role: this.role,
    active: '',
    page: 1,
    pageSize: PAGE_SIZE,
  });
  protected readonly data = signal<UsersPageData | null>(null);
  protected readonly chargement = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly dialogue = signal<Dialogue | null>(null);
  protected readonly operationEnCours = signal(false);

  protected readonly dialogError = signal<string | null>(null);

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil((this.data()?.total ?? 0) / this.filter().pageSize)),
  );
  protected readonly noResult = computed(
    () => !this.chargement() && !this.error() && this.data()?.elements.length === 0,
  );
  protected readonly activeFilter = computed(() => {
    const filter = this.filter();
    return !!(filter.search || filter.active);
  });

  ngOnInit(): void {
    this.recherche$
      .pipe(
        debounceTime(SEARCH_DELAY_MS),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destruction),
      )
      .subscribe((search) => this.updateFilter({ search }));
    this.load();
  }

  protected typeSearch(value: string): void {
    this.recherche$.next(value);
  }

  protected updateFilter(modification: Partial<UserFilter>): void {
    this.filter.update((filter) => ({ ...filter, page: 1, ...modification }));
    this.load();
  }

  protected changePage(page: number): void {
    this.filter.update((filter) => ({ ...filter, page }));
    this.load();
  }

  protected load(): void {
    this.chargement.set(true);
    this.error.set(null);
    this.service
      .list(this.filter())
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (page) => {
          this.data.set(page);
          this.chargement.set(false);
        },
        error: (e: ApiError) => {
          this.error.set(e.message);
          this.chargement.set(false);
        },
      });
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
    const dialogue = this.dialogue();
    if (dialogue?.type === 'creation') {
      this.run(this.service.create(entry), (result) => {
        this.open({ type: 'identifiants', result });
        this.load();
      });
    }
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
