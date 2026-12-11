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
import { ApiError } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { Modale } from '../../shared/components/modale/modale';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { Terminal, STATUS_LABELS, TerminalStatus, TERMINALS_PAGE_SIZE } from './bornes.model';
import { TerminalsService } from './bornes.service';

type ActionConfirmable = 'regenerate' | 'disconnect' | 'revoke' | 'delete';

type Dialogue =
  { type: 'creation' } | { type: 'confirmation'; action: ActionConfirmable; terminal: Terminal };

const TEXTES_CONFIRMATION: Record<
  ActionConfirmable,
  { titre: string; bouton: string; message: (b: Terminal) => string; danger: boolean }
> = {
  regenerate: {
    titre: "Nouveau code d'appairage",
    bouton: 'Générer un code',
    message: (b) =>
      `Un nouveau code sera généré pour « ${b.name} ». L'appareil actuel, s'il y en a un, perdra son accès immédiatement.`,
    danger: false,
  },
  disconnect: {
    titre: 'Déconnecter la borne',
    bouton: 'Déconnecter',
    message: (b) =>
      `« ${b.name} » sera déconnectée immédiatement et reviendra à l'écran de saisie du code. Son code reste valable : elle pourra être reconnectée avec.`,
    danger: false,
  },
  revoke: {
    titre: 'Révoquer la borne',
    bouton: 'Révoquer',
    message: (b) =>
      `« ${b.name} » cessera de fonctionner immédiatement. Cette action est définitive pour cette borne.`,
    danger: true,
  },
  delete: {
    titre: 'Supprimer la borne',
    bouton: 'Supprimer',
    message: (b) => `« ${b.name} » sera révoquée et n'apparaîtra plus dans la liste.`,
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
export class TerminalsPage implements OnInit {
  private readonly service = inject(TerminalsService);
  private readonly destruction = inject(DestroyRef);

  protected readonly fuseau = FUSEAU_ECOLE;
  protected readonly formulaire = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    location: ['', Validators.maxLength(120)],
  });

  protected readonly terminals = signal<Terminal[] | null>(null);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.total() / TERMINALS_PAGE_SIZE)),
  );
  protected readonly chargement = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly dialogue = signal<Dialogue | null>(null);
  protected readonly operationEnCours = signal(false);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly codesVisibles = signal<ReadonlySet<string>>(new Set());
  protected readonly codeCopieId = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.chargement.set(true);
    this.error.set(null);
    this.service
      .list(this.page(), TERMINALS_PAGE_SIZE)
      .pipe(takeUntilDestroyed(this.destruction))
      .subscribe({
        next: (result) => {
          if (result.elements.length === 0 && this.page() > 1) {
            this.page.set(this.page() - 1);
            this.load();
            return;
          }
          this.terminals.set(result.elements);
          this.total.set(result.total);
          this.chargement.set(false);
        },
        error: (e: ApiError) => {
          this.error.set(e.message);
          this.chargement.set(false);
        },
      });
  }

  protected changePage(page: number): void {
    this.page.set(Math.min(Math.max(1, page), this.totalPages()));
    this.load();
  }

  protected open(dialogue: Dialogue): void {
    this.dialogError.set(null);
    this.dialogue.set(dialogue);
  }

  protected fermer(): void {
    this.dialogue.set(null);
    this.dialogError.set(null);
    this.formulaire.reset();
  }

  protected textesConfirmation(action: ActionConfirmable) {
    return TEXTES_CONFIRMATION[action];
  }

  protected statusLabel(status: TerminalStatus): string {
    return STATUS_LABELS[status];
  }

  protected statusClass(terminal: Terminal): string {
    if (terminal.status === 'REVOKED') return 'bg-rose-50 text-rose-600';
    if (terminal.status === 'PENDING') return 'bg-amber-50 text-amber-700';
    return terminal.online ? 'bg-emerald-50 text-emerald-700' : 'bg-[#F3F4F6] text-[#6B7280]';
  }

  protected statusText(terminal: Terminal): string {
    if (terminal.status === 'ACTIVE') return terminal.online ? 'En ligne' : 'Hors ligne';
    return this.statusLabel(terminal.status);
  }

  protected create(): void {
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      return;
    }
    const { name, location } = this.formulaire.getRawValue();
    this.run(
      this.service.create({
        name: name.trim(),
        ...(location.trim() && { location: location.trim() }),
      }),
      () => {
        this.formulaire.reset();
        this.fermer();
        this.load();
      },
    );
  }

  protected runAction(): void {
    const dialogue = this.dialogue();
    if (dialogue?.type !== 'confirmation') return;
    const { action, terminal } = dialogue;

    if (action === 'regenerate') {
      this.run(this.service.regenerateCode(terminal.id), () => {
        this.fermer();
        this.load();
      });
      return;
    }
    const operations: Record<'disconnect' | 'revoke' | 'delete', () => Observable<unknown>> = {
      disconnect: () => this.service.disconnect(terminal.id),
      revoke: () => this.service.revoke(terminal.id),
      delete: () => this.service.delete(terminal.id),
    };
    const operation = operations[action]();
    this.run(operation, () => {
      this.fermer();
      this.load();
    });
  }

  protected toggleTerminalCode(id: string): void {
    this.codesVisibles.update((ids) => {
      const suivants = new Set(ids);
      if (!suivants.delete(id)) suivants.add(id);
      return suivants;
    });
  }

  protected async copyTerminalCode(terminal: Terminal): Promise<void> {
    if (!terminal.pairingCode) return;
    await navigator.clipboard.writeText(terminal.pairingCode);
    this.codeCopieId.set(terminal.id);
  }

  protected invalidField(champ: 'name' | 'location'): boolean {
    const controle = this.formulaire.controls[champ];
    return controle.invalid && (controle.touched || controle.dirty);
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
