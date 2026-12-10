import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UiIcon } from '../../shared/components/ui-icon/ui-icon';

/** Champ de mot de passe avec bouton afficher/masquer. */
@Component({
  selector: 'app-champ-mot-de-passe',
  standalone: true,
  imports: [ReactiveFormsModule, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label [for]="idChamp()" class="mb-1 block text-[12px] font-medium text-[#374151]">{{
      libelle()
    }}</label>
    <div class="relative">
      <input
        [id]="idChamp()"
        [type]="visible() ? 'text' : 'password'"
        [formControl]="controle()"
        [attr.autocomplete]="autocompletion()"
        class="champ pr-10"
      />
      <button
        type="button"
        class="bouton-icone absolute top-0.5 right-0.5"
        [attr.aria-label]="visible() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
        (click)="visible.set(!visible())"
      >
        <app-ui-icon [name]="visible() ? 'eye-off' : 'eye'" [size]="16" />
      </button>
    </div>
  `,
})
export class ChampMotDePasse {
  readonly idChamp = input.required<string>();
  readonly libelle = input.required<string>();
  readonly controle = input.required<FormControl<string>>();
  readonly autocompletion = input('current-password');
  protected readonly visible = signal(false);
}
