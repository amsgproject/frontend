import { Component, inject } from '@angular/core';
import { DayGroup, WeekGroup } from '../../core/models/time-tracker.model';
import { TimeTrackerService } from '../../core/services/time-tracker.service';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';
import { TimeEntryRow } from './components/time-entry-row/time-entry-row';
import { TimerBar } from './components/timer-bar/timer-bar';

@Component({
  selector: 'app-time-tracker',
  standalone: true,
  imports: [TimerBar, TimeEntryRow, UiIcon],
  templateUrl: './time-tracker.html',
})
export class TimeTracker {
  protected readonly tracker = inject(TimeTrackerService);

  protected addEntryToDay(week: WeekGroup, day: DayGroup): void {
    this.tracker.addManualEntry({
      dateKey: day.dateKey,
      dayLabel: day.dayLabel,
      weekId: week.weekId,
      weekLabel: week.weekLabel,
    });
  }
}
