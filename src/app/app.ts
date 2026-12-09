import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from './layout/sidebar/sidebar';
import { UiIcon } from './shared/components/ui-icon/ui-icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, UiIcon],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly mobileMenuOpen = signal(false);

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
