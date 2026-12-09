import { Component, inject, input, signal } from '@angular/core';
import { TimeEntry } from '../../../../core/models/time-tracker.model';
import { TimeTrackerService } from '../../../../core/services/time-tracker.service';
import { ToggleSwitch } from '../../../../shared/components/toggle-switch/toggle-switch';
import { UiIcon } from '../../../../shared/components/ui-icon/ui-icon';

@Component({
  selector: 'app-time-entry-row',
  standalone: true,
  imports: [ToggleSwitch, UiIcon],
  templateUrl: './time-entry-row.html',
})
export class TimeEntryRow {
  protected readonly tracker = inject(TimeTrackerService);
  readonly entry = input.required<TimeEntry>();

  protected readonly menuOpen = signal(false);

  protected onProjectChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.tracker.updateEntry(this.entry().id, { projectId: select.value });
  }

  protected onDescriptionChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.tracker.updateEntry(this.entry().id, { description: inputEl.value });
  }

  protected onBillableChange(billable: boolean): void {
    this.tracker.updateEntry(this.entry().id, { billable });
  }

  protected onResume(): void {
    this.tracker.resumeEntry(this.entry());
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected onDuplicate(): void {
    this.tracker.duplicateEntry(this.entry());
    this.menuOpen.set(false);
  }

  protected onDelete(): void {
    this.tracker.deleteEntry(this.entry().id);
    this.menuOpen.set(false);
  }
}
