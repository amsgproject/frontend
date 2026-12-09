import { Injectable, computed, signal } from '@angular/core';
import { DayGroup, Project, TimeEntry, TrackerMode, WeekGroup } from '../models/time-tracker.model';

const INITIAL_PROJECTS: Project[] = [
  { id: 'proj-webflow', name: 'Website on Webflow', color: '#7C3AED' },
  { id: 'proj-case-study', name: 'Case study', color: '#2563EB' },
  { id: 'proj-mobile', name: 'Mobile design', color: '#059669' },
  { id: 'proj-client', name: 'Client work', color: '#EA580C' },
  { id: 'proj-behance', name: 'Behance shot', color: '#DB2777' },
];

const INITIAL_ENTRIES: TimeEntry[] = [
  {
    id: 'entry-1',
    projectId: 'proj-webflow',
    description: 'Powerful content management system that simplifies responsive site launches',
    startTime: '10:30 am',
    endTime: '11:30 am',
    durationSeconds: 3600,
    billable: true,
    dateKey: '2024-04-11',
    dayLabel: 'Today',
    weekId: 'this-week',
    weekLabel: 'This week',
  },
  {
    id: 'entry-2',
    projectId: 'proj-case-study',
    description: 'By leveraging the latest technologies and product discovery insights',
    startTime: '10:30 am',
    endTime: '11:30 am',
    durationSeconds: 3600,
    billable: true,
    dateKey: '2024-04-10',
    dayLabel: 'Yesterday',
    weekId: 'this-week',
    weekLabel: 'This week',
  },
  {
    id: 'entry-3',
    projectId: 'proj-mobile',
    description: 'Mobile design encompasses the art and science of crafting fluid interfaces',
    startTime: '10:30 am',
    endTime: '11:30 am',
    durationSeconds: 3600,
    billable: true,
    dateKey: '2024-04-10',
    dayLabel: 'Yesterday',
    weekId: 'this-week',
    weekLabel: 'This week',
  },
  {
    id: 'entry-4',
    projectId: 'proj-client',
    description: 'Client work involves collaborating with external teams on design deliverables',
    startTime: '10:30 am',
    endTime: '11:30 am',
    durationSeconds: 3600,
    billable: true,
    dateKey: '2024-04-05',
    dayLabel: 'Fri, Apr 5',
    weekId: 'apr-1-apr-7',
    weekLabel: 'Apr 1 - Apr 7',
  },
  {
    id: 'entry-5',
    projectId: 'proj-behance',
    description: 'From creative projects like graphic design to interactive product showcases',
    startTime: '10:30 am',
    endTime: '11:30 am',
    durationSeconds: 3600,
    billable: true,
    dateKey: '2024-04-02',
    dayLabel: 'Tue, Apr 2',
    weekId: 'apr-1-apr-7',
    weekLabel: 'Apr 1 - Apr 7',
  },
];

@Injectable({
  providedIn: 'root',
})
export class TimeTrackerService {
  readonly projects = signal<Project[]>(INITIAL_PROJECTS);
  readonly entries = signal<TimeEntry[]>(INITIAL_ENTRIES);

  // Active timer bar state (initialized to 02:10:32 to match the reference template)
  readonly draftDescription = signal<string>('');
  readonly draftProjectId = signal<string>('');
  readonly draftBillable = signal<boolean>(true);
  readonly trackerMode = signal<TrackerMode>('timer');
  readonly elapsedSeconds = signal<number>(2 * 3600 + 10 * 60 + 32);
  readonly manualDurationInput = signal<string>('01:00:00');
  readonly isRunning = signal<boolean>(false);

  private timerIntervalId: ReturnType<typeof setInterval> | null = null;
  private nextIdCounter = 100;

  readonly weekGroups = computed<WeekGroup[]>(() => {
    const entries = this.entries();
    const weekMap = new Map<string, WeekGroup>();

    for (const entry of entries) {
      let week = weekMap.get(entry.weekId);
      if (!week) {
        week = {
          weekId: entry.weekId,
          weekLabel: entry.weekLabel,
          totalSeconds: 0,
          days: [],
        };
        weekMap.set(entry.weekId, week);
      }

      week.totalSeconds += entry.durationSeconds;

      let day: DayGroup | undefined = week.days.find((d) => d.dateKey === entry.dateKey);
      if (!day) {
        day = {
          dateKey: entry.dateKey,
          dayLabel: entry.dayLabel,
          totalSeconds: 0,
          entries: [],
        };
        week.days.push(day);
      }

      day.totalSeconds += entry.durationSeconds;
      day.entries.push(entry);
    }

    return Array.from(weekMap.values());
  });

  readonly formattedElapsed = computed(() => this.formatDuration(this.elapsedSeconds()));

  formatDuration(totalSeconds: number): string {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const seconds = safeSeconds % 60;
    return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, '0')).join(':');
  }

  parseDuration(formatted: string): number {
    const parts = formatted.trim().split(':').map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n) && n >= 0)) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2 && parts.every((n) => !Number.isNaN(n) && n >= 0)) {
      return parts[0] * 3600 + parts[1] * 60;
    }
    return 3600;
  }

  getProjectById(projectId: string): Project | undefined {
    return this.projects().find((project) => project.id === projectId);
  }

  setMode(mode: TrackerMode): void {
    if (this.isRunning() && mode === 'manual') {
      this.stopIntervalOnly();
    }
    this.trackerMode.set(mode);
  }

  toggleTimer(): void {
    if (this.trackerMode() === 'manual') {
      this.addManualEntry();
      return;
    }

    if (this.isRunning()) {
      this.stopAndSaveTimer();
    } else {
      this.startTimer();
    }
  }

  startTimer(): void {
    if (this.isRunning()) {
      return;
    }
    this.trackerMode.set('timer');
    this.isRunning.set(true);
    this.timerIntervalId = setInterval(() => {
      this.elapsedSeconds.update((value) => value + 1);
    }, 1000);
  }

  stopAndSaveTimer(): void {
    this.stopIntervalOnly();
    const duration = Math.max(60, this.elapsedSeconds());
    const now = new Date();
    const start = new Date(now.getTime() - duration * 1000);

    const newEntry: TimeEntry = {
      id: this.generateId(),
      projectId: this.draftProjectId() || this.projects()[0].id,
      description: this.draftDescription().trim() || 'Untitled time entry',
      startTime: this.formatClockTime(start),
      endTime: this.formatClockTime(now),
      durationSeconds: duration,
      billable: this.draftBillable(),
      dateKey: '2024-04-11',
      dayLabel: 'Today',
      weekId: 'this-week',
      weekLabel: 'This week',
    };

    this.entries.update((list) => [newEntry, ...list]);
    this.draftDescription.set('');
    this.elapsedSeconds.set(0);
  }

  addManualEntry(targetDay?: {
    dateKey: string;
    dayLabel: string;
    weekId: string;
    weekLabel: string;
  }): void {
    const duration = this.parseDuration(this.manualDurationInput());
    const newEntry: TimeEntry = {
      id: this.generateId(),
      projectId: this.draftProjectId() || this.projects()[0].id,
      description: this.draftDescription().trim() || 'New logged task',
      startTime: '10:30 am',
      endTime: '11:30 am',
      durationSeconds: duration,
      billable: this.draftBillable(),
      dateKey: targetDay?.dateKey ?? '2024-04-11',
      dayLabel: targetDay?.dayLabel ?? 'Today',
      weekId: targetDay?.weekId ?? 'this-week',
      weekLabel: targetDay?.weekLabel ?? 'This week',
    };

    this.entries.update((list) => [newEntry, ...list]);
    this.draftDescription.set('');
  }

  resumeEntry(entry: TimeEntry): void {
    this.stopIntervalOnly();
    this.draftProjectId.set(entry.projectId);
    this.draftDescription.set(entry.description);
    this.draftBillable.set(entry.billable);
    this.elapsedSeconds.set(0);
    this.startTimer();
  }

  updateEntry(id: string, patch: Partial<TimeEntry>): void {
    this.entries.update((list) =>
      list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  duplicateEntry(entry: TimeEntry): void {
    const copy: TimeEntry = {
      ...entry,
      id: this.generateId(),
    };
    this.entries.update((list) => {
      const index = list.findIndex((item) => item.id === entry.id);
      if (index === -1) {
        return [copy, ...list];
      }
      return [...list.slice(0, index + 1), copy, ...list.slice(index + 1)];
    });
  }

  deleteEntry(id: string): void {
    this.entries.update((list) => list.filter((item) => item.id !== id));
  }

  private stopIntervalOnly(): void {
    if (this.timerIntervalId !== null) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
    this.isRunning.set(false);
  }

  private generateId(): string {
    this.nextIdCounter += 1;
    return `entry-${this.nextIdCounter}`;
  }

  private formatClockTime(date: Date): string {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${period}`;
  }
}
