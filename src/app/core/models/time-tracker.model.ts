export type TrackerMode = 'manual' | 'timer';

export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  description: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  billable: boolean;
  dateKey: string;
  dayLabel: string;
  weekId: string;
  weekLabel: string;
}

export interface DayGroup {
  dateKey: string;
  dayLabel: string;
  totalSeconds: number;
  entries: TimeEntry[];
}

export interface WeekGroup {
  weekId: string;
  weekLabel: string;
  totalSeconds: number;
  days: DayGroup[];
}

export type IconName =
  | 'timesheet'
  | 'clock'
  | 'calendar'
  | 'dashboard'
  | 'reports'
  | 'projects'
  | 'teams'
  | 'clients'
  | 'tags'
  | 'settings'
  | 'logout'
  | 'more-vertical'
  | 'more-horizontal'
  | 'chevron-right'
  | 'chevron-down'
  | 'bell'
  | 'note'
  | 'refresh'
  | 'plus-circle'
  | 'play'
  | 'square'
  | 'calendar-small'
  | 'calendar-plus'
  | 'trash'
  | 'copy'
  | 'menu'
  | 'x'
  | 'arrow-right'
  | 'book'
  | 'link'
  | 'qr-code'
  | 'check-circle'
  | 'x-circle'
  | 'receipt'
  | 'pencil'
  | 'search'
  | 'key'
  | 'eye'
  | 'eye-off'
  | 'power'
  | 'shield';

export interface NavItem {
  label: string;
  route: string;
  icon: IconName;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}
