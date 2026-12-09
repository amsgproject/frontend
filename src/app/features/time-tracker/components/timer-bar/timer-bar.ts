import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TimeTrackerService } from '../../../../core/services/time-tracker.service';
import { ToggleSwitch } from '../../../../shared/components/toggle-switch/toggle-switch';
import { UiIcon } from '../../../../shared/components/ui-icon/ui-icon';

@Component({
  selector: 'app-timer-bar',
  standalone: true,
  imports: [FormsModule, ToggleSwitch, UiIcon],
  templateUrl: './timer-bar.html',
})
export class TimerBar {
  protected readonly tracker = inject(TimeTrackerService);
  protected readonly projectMenuOpen = signal(false);

  protected readonly selectedProject = computed(() => {
    const id = this.tracker.draftProjectId();
    return id ? this.tracker.getProjectById(id) : undefined;
  });

  protected toggleProjectMenu(): void {
    this.projectMenuOpen.update((open) => !open);
  }

  protected selectProject(projectId: string): void {
    this.tracker.draftProjectId.set(projectId);
    this.projectMenuOpen.set(false);
  }

  protected onDescriptionInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.tracker.draftDescription.set(target.value);
  }

  protected onManualDurationInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.tracker.manualDurationInput.set(target.value);
  }
}
