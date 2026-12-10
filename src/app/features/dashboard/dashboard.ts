import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <div class="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-6 sm:px-7">
      <header class="flex items-center justify-between gap-4">
        <h1 class="text-[22px] font-bold tracking-[-0.02em] text-[#111827]">Tableau de bord</h1>
      </header>
    </div>
  `,
})
export class Dashboard {}
