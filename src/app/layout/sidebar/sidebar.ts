import { Component, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavSection } from '../../core/models/time-tracker.model';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, UiIcon],
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly navigate = output<void>();

  protected readonly sections: NavSection[] = [
    {
      items: [
        { label: 'Timesheet', route: '/timesheet', icon: 'timesheet' },
        { label: 'Time tracker', route: '/time-tracker', icon: 'clock' },
        { label: 'Calendar', route: '/calendar', icon: 'calendar' },
      ],
    },
    {
      title: 'ANALYZE',
      items: [
        { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
        { label: 'Reports', route: '/reports', icon: 'reports' },
      ],
    },
    {
      title: 'MANAGE',
      items: [
        { label: 'Projects', route: '/projects', icon: 'projects' },
        { label: 'Teams', route: '/teams', icon: 'teams' },
        { label: 'Clients', route: '/clients', icon: 'clients' },
        { label: 'Tags', route: '/tags', icon: 'tags' },
        { label: 'Settings', route: '/settings', icon: 'settings' },
      ],
    },
  ];
}
