import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { RoomsService, Room } from './salles.service';

@Component({
  selector: 'app-salles-page',
  standalone: true,
  imports: [ReactiveFormsModule, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './salles-page.html',
})
export class SallesPage implements OnInit {
  private readonly service = inject(RoomsService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly rooms = signal<Room[]>([]);
  protected readonly loading = signal(true);
  protected readonly showCreate = signal(false);
  protected readonly saving = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly createForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
  });

  protected readonly editForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.service
      .findAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rooms) => {
          this.rooms.set(rooms);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected submitCreate(): void {
    if (this.createForm.invalid) return;
    this.saving.set(true);
    this.formError.set(null);
    this.service
      .create(this.createForm.value.name as string)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.showCreate.set(false);
          this.createForm.reset();
          this.load();
          this.saving.set(false);
        },
        error: (e: Error) => {
          this.formError.set(e.message);
          this.saving.set(false);
        },
      });
  }

  protected startEdit(room: Room): void {
    this.editingId.set(room.id);
    this.editForm.setValue({ name: room.name });
  }

  protected submitEdit(id: string): void {
    if (this.editForm.invalid) return;
    this.service
      .update(id, this.editForm.value.name as string)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.editingId.set(null);
          this.load();
        },
      });
  }

  protected deleteRoom(id: string): void {
    this.service
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.load() });
  }
}
