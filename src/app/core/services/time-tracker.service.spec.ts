import { TestBed } from '@angular/core/testing';
import { TimeTrackerService } from './time-tracker.service';

describe('TimeTrackerService', () => {
  let service: TimeTrackerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TimeTrackerService);
  });

  it('should group initial entries into two weeks with expected totals', () => {
    const weeks = service.weekGroups();
    expect(weeks.length).toBe(2);
    expect(weeks[0].weekLabel).toBe('This week');
    expect(service.formatDuration(weeks[0].totalSeconds)).toBe('03:00:00');
    expect(weeks[1].weekLabel).toBe('Apr 1 - Apr 7');
    expect(service.formatDuration(weeks[1].totalSeconds)).toBe('02:00:00');
  });

  it('should format durations as HH:MM:SS', () => {
    expect(service.formatDuration(0)).toBe('00:00:00');
    expect(service.formatDuration(7832)).toBe('02:10:32');
  });

  it('should add a manual entry and update totals', () => {
    service.draftDescription.set('Sprint planning');
    service.manualDurationInput.set('01:30:00');
    service.addManualEntry();

    const thisWeek = service.weekGroups()[0];
    expect(service.formatDuration(thisWeek.totalSeconds)).toBe('04:30:00');
    expect(thisWeek.days[0].entries[0].description).toBe('Sprint planning');
  });

  it('should update and delete an entry', () => {
    const initialCount = service.entries().length;
    const first = service.entries()[0];

    service.updateEntry(first.id, { billable: false });
    expect(service.entries()[0].billable).toBe(false);

    service.deleteEntry(first.id);
    expect(service.entries().length).toBe(initialCount - 1);
  });
});
