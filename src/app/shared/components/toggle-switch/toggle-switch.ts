import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-toggle-switch',
  standalone: true,
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked()"
      [attr.aria-label]="ariaLabel()"
      (click)="toggle()"
      class="relative inline-flex h-[20px] w-[36px] shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
      [class.bg-[#7C3AED]]="checked()"
      [class.bg-[#D1D5DB]]="!checked()"
    >
      <span
        class="pointer-events-none inline-block h-[16px] w-[16px] rounded-full bg-white shadow-xs transition-transform duration-200"
        [class.translate-x-[18px]]="checked()"
        [class.translate-x-[2px]]="!checked()"
      ></span>
    </button>
  `,
})
export class ToggleSwitch {
  readonly checked = input<boolean>(false);
  readonly ariaLabel = input<string>('Toggle billable');
  readonly checkedChange = output<boolean>();

  protected toggle(): void {
    this.checkedChange.emit(!this.checked());
  }
}
