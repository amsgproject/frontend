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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { UserActions } from './actions-utilisateur';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { UserDetail, Role, roleLabel } from './utilisateurs.model';
import { UsersService } from './utilisateurs.service';

interface SectionLiee {
  id: string;
  titre: string;
  description: string;
}

/** Sections reliées à un professeur ; elles se rempliront avec les fonctionnalités correspondantes. */
const TEACHER_SECTIONS: SectionLiee[] = [
  { id: 'cours', titre: 'Cours', description: 'Les cours enseignés par ce professeur.' },
  { id: 'pointages', titre: 'Pointages', description: "L'historique de ses pointages." },
  {
    id: 'facturation',
    titre: 'Facturation',
    description: 'Ses relevés mensuels et montants à payer.',
  },
];

@Component({
  selector: 'app-detail-utilisateur-page',
  standalone: true,
  imports: [UserActions, DatePipe, RouterLink, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detail-utilisateur-page.html',
})
export class UserDetailPage implements OnInit {
  private readonly service = inject(UsersService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destruction = inject(DestroyRef);

  protected readonly role = this.route.snapshot.data['role'] as Role;
  private readonly id = this.route.snapshot.paramMap.get('id') ?? '';

  protected readonly fuseau = FUSEAU_ECOLE;
  protected readonly roleLabel = roleLabel;
  protected readonly retour = this.role === 'TEACHER' ? '/professeurs' : '/gestionnaires';
  protected readonly backLabel = this.role === 'TEACHER' ? 'Professeurs' : 'Gestionnaires';
  protected readonly onglets: SectionLiee[] = [
    { id: 'informations', titre: 'Informations', description: '' },
    ...(this.role === 'TEACHER' ? TEACHER_SECTIONS : []),
  ];
  protected readonly activeTab = signal('informations');

  protected readonly detail = signal<UserDetail | null>(null);
  protected readonly chargement = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly initiales = computed(() => {
    const d = this.detail();
    return d ? `${d.firstName[0] ?? ''}${d.lastName[0] ?? ''}`.toUpperCase() : '';
  });

  ngOnInit(): void {
    this.load();
  }

  protected choisir(id: string): void {
    this.activeTab.set(id);
  }

  /** Navigation clavier d'un onglet à l'autre (flèches, début, fin). */
  protected naviguer(evenement: KeyboardEvent, index: number): void {
    const last = this.onglets.length - 1;
    const cible = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[evenement.key];
    if (cible === undefined) return;
    evenement.preventDefault();
    this.choisir(this.onglets[cible].id);
    document.getElementById(`onglet-${this.onglets[cible].id}`)?.focus();
  }

  protected retourner(): void {
    void this.router.navigateByUrl(this.retour);
  }

  /** Après une action : recharge la fiche sans réafficher l'écran de chargement. */
  protected refresh(): void {
    this.load(false);
  }

  protected load(withLoading = true): void {
    if (withLoading) this.chargement.set(true);
    this.error.set(null);
    this.service
      .find(this.id)
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.chargement.set(false);
        },
        error: (e: ApiError) => {
          this.error.set(e.message);
          this.chargement.set(false);
        },
      });
  }
}
