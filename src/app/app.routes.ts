import { Routes } from '@angular/router';
import { PlaceholderPage } from './features/placeholder-page/placeholder-page';
import { TimeTracker } from './features/time-tracker/time-tracker';

export const routes: Routes = [
  { path: '', redirectTo: 'time-tracker', pathMatch: 'full' },
  { path: 'time-tracker', component: TimeTracker, title: 'Time Tracker — Wecrafts.com' },
  {
    path: 'timesheet',
    component: PlaceholderPage,
    data: { title: 'Timesheet' },
    title: 'Timesheet — Wecrafts.com',
  },
  {
    path: 'calendar',
    component: PlaceholderPage,
    data: { title: 'Calendar' },
    title: 'Calendar — Wecrafts.com',
  },
  {
    path: 'dashboard',
    component: PlaceholderPage,
    data: { title: 'Dashboard' },
    title: 'Dashboard — Wecrafts.com',
  },
  {
    path: 'reports',
    component: PlaceholderPage,
    data: { title: 'Reports' },
    title: 'Reports — Wecrafts.com',
  },
  {
    path: 'projects',
    component: PlaceholderPage,
    data: { title: 'Projects' },
    title: 'Projects — Wecrafts.com',
  },
  {
    path: 'teams',
    component: PlaceholderPage,
    data: { title: 'Teams' },
    title: 'Teams — Wecrafts.com',
  },
  {
    path: 'clients',
    component: PlaceholderPage,
    data: { title: 'Clients' },
    title: 'Clients — Wecrafts.com',
  },
  {
    path: 'tags',
    component: PlaceholderPage,
    data: { title: 'Tags' },
    title: 'Tags — Wecrafts.com',
  },
  {
    path: 'settings',
    component: PlaceholderPage,
    data: { title: 'Settings' },
    title: 'Settings — Wecrafts.com',
  },
  { path: '**', redirectTo: 'time-tracker' },
];
