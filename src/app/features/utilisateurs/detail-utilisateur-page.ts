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
import { ErreurApi } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { DirectivePeut } from '../../core/auth/directive-peut';
import { ActionsUtilisateur } from './actions-utilisateur';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { DetailUtilisateur, Role, libelleRole } from './utilisateurs.model';
import { UtilisateursService } from './utilisateurs.service';

interface SectionLiee {
  id: string;
  titre: string;
  description: string;
}

/** Sections reliées à un professeur ; elles se rempliront avec les fonctionnalités correspondantes. */
const SECTIONS_PROFESSEUR: SectionLiee[] = [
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
  imports: [DirectivePeut, ActionsUtilisateur, DatePipe, RouterLink, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detail-utilisateur-page.html',
})
export class DetailUtilisateurPage implements OnInit {
  private readonly service = inject(UtilisateursService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destruction = inject(DestroyRef);

  protected readonly role = this.route.snapshot.data['role'] as Role;
  private readonly id = this.route.snapshot.paramMap.get('id') ?? '';

  protected readonly fuseau = FUSEAU_ECOLE;
  protected readonly libelleRole = libelleRole;
  protected readonly retour = this.role === 'PROFESSEUR' ? '/professeurs' : '/gestionnaires';
  protected readonly libelleRetour = this.role === 'PROFESSEUR' ? 'Professeurs' : 'Gestionnaires';
  protected readonly onglets: SectionLiee[] = [
    { id: 'informations', titre: 'Informations', description: '' },
    ...(this.role === 'PROFESSEUR' ? SECTIONS_PROFESSEUR : []),
  ];
  protected readonly ongletActif = signal('informations');

  protected readonly detail = signal<DetailUtilisateur | null>(null);
  protected readonly chargement = signal(true);
  protected readonly erreur = signal<string | null>(null);
  protected readonly initiales = computed(() => {
    const d = this.detail();
    return d ? `${d.prenom[0] ?? ''}${d.nom[0] ?? ''}`.toUpperCase() : '';
  });

  ngOnInit(): void {
    this.charger();
  }

  protected choisir(id: string): void {
    this.ongletActif.set(id);
  }

  /** Navigation clavier d'un onglet à l'autre (flèches, début, fin). */
  protected naviguer(evenement: KeyboardEvent, index: number): void {
    const dernier = this.onglets.length - 1;
    const cible = {
      ArrowRight: index === dernier ? 0 : index + 1,
      ArrowLeft: index === 0 ? dernier : index - 1,
      Home: 0,
      End: dernier,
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
  protected rafraichir(): void {
    this.charger(false);
  }

  protected charger(avecChargement = true): void {
    if (avecChargement) this.chargement.set(true);
    this.erreur.set(null);
    this.service
      .trouver(this.id)
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.chargement.set(false);
        },
        error: (e: ErreurApi) => {
          this.erreur.set(e.message);
          this.chargement.set(false);
        },
      });
  }
}
