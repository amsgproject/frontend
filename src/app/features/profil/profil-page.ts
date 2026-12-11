import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ClientGraphql, ApiError } from '../../core/api/client-graphql';
import { FUSEAU_ECOLE } from '../../core/config/ecole';
import { OngletInformations } from './onglet-informations';
import { PasswordTab } from './onglet-mot-de-passe';
import { LIBELLES_ROLE, MyProfile } from './profil.model';

type OngletId = 'informations' | 'mot-de-passe';

const ONGLETS: { id: OngletId; titre: string }[] = [
  { id: 'informations', titre: 'Informations' },
  { id: 'mot-de-passe', titre: 'Mot de passe' },
];

const REQUETE = `
  query {
    me { email firstName lastName role createdAt teacher { phone } }
  }`;

@Component({
  selector: 'app-profil-page',
  standalone: true,
  imports: [DatePipe, OngletInformations, PasswordTab],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-6 sm:px-7">
      <header>
        <h1 class="text-[22px] font-semibold tracking-tight text-[#111827]">Profil</h1>
        <p class="mt-0.5 text-[12.5px] text-[#9CA3AF]">Gérez votre compte et votre mot de passe</p>
      </header>

      @if (error(); as message) {
        <p role="alert" class="rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] text-rose-700">
          {{ message }}
        </p>
      } @else if (profile(); as p) {
        <section
          class="flex flex-wrap items-center gap-4 rounded-2xl border border-[#ECEEF2] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.02)]"
        >
          <div
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF7838] to-[#F2551C] text-[18px] font-semibold text-white"
            aria-hidden="true"
          >
            {{ initiales() }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-[17px] font-semibold text-[#111827]">
              {{ p.firstName }} {{ p.lastName }}
            </p>
            <p class="truncate text-[12.5px] text-[#6B7280]">{{ p.email }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-[#F2551C]"
            >
              {{ roleLabel() }}
            </span>
            <span class="tabular-nums text-[11.5px] text-[#9CA3AF]">
              Compte créé le {{ p.createdAt | date: 'dd/MM/yyyy' : fuseau }}
            </span>
          </div>
        </section>

        <div>
          <div
            role="tablist"
            aria-label="Sections du profile"
            class="flex gap-1 border-b border-[#ECEEF2]"
          >
            @for (onglet of onglets; track onglet.id) {
              <button
                type="button"
                role="tab"
                [id]="'onglet-' + onglet.id"
                [attr.aria-selected]="activeTab() === onglet.id"
                [attr.aria-controls]="'panneau-' + onglet.id"
                class="-mb-px cursor-pointer border-b-2 px-3.5 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#F2551C]"
                [class]="
                  activeTab() === onglet.id
                    ? 'border-[#F2551C] text-[#111827]'
                    : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                "
                (click)="activeTab.set(onglet.id)"
              >
                {{ onglet.titre }}
              </button>
            }
          </div>

          <section
            role="tabpanel"
            [id]="'panneau-' + activeTab()"
            [attr.aria-labelledby]="'onglet-' + activeTab()"
            class="mt-4 rounded-2xl border border-[#ECEEF2] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.02)]"
          >
            @switch (activeTab()) {
              @case ('informations') {
                <app-onglet-informations [profile]="p" (enregistre)="load()" />
                @if (p.teacher; as profile) {
                  <div class="mt-6 max-w-xl border-t border-[#ECEEF2] pt-5">
                    <h2 class="text-[13px] font-semibold text-[#111827]">Fiche professeur</h2>
                    <p class="mt-0.5 text-[11.5px] text-[#9CA3AF]">
                      Modifiable par l'administration.
                    </p>
                    <dl class="mt-3 grid grid-cols-1 gap-3 text-[13px] ">
                      <div>
                        <dt class="text-[11.5px] text-[#9CA3AF]">Téléphone</dt>
                        <dd class="mt-0.5 font-medium text-[#111827]">
                          {{ profile.phone || 'Non renseigné' }}
                        </dd>
                      </div>
                    </dl>
                  </div>
                }
              }
              @case ('mot-de-passe') {
                <app-onglet-mot-de-passe />
              }
            }
          </section>
        </div>
      } @else {
        <p class="py-16 text-center text-[13px] text-[#6B7280]" role="status">Chargement…</p>
      }
    </div>
  `,
})
export class ProfilePage implements OnInit {
  private readonly client = inject(ClientGraphql);
  private readonly destruction = inject(DestroyRef);

  protected readonly onglets = ONGLETS;
  protected readonly fuseau = FUSEAU_ECOLE;
  protected readonly activeTab = signal<OngletId>('informations');
  protected readonly profile = signal<MyProfile | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly initiales = computed(() => {
    const p = this.profile();
    return p ? `${p.firstName.charAt(0)}${p.lastName.charAt(0)}`.toUpperCase() : '';
  });
  protected readonly roleLabel = computed(() => {
    const role = this.profile()?.role ?? '';
    return LIBELLES_ROLE[role] ?? role;
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.client
      .run<{ me: MyProfile }>(REQUETE)
      .pipe(
        map((data) => data.me),
        takeUntilDestroyed(this.destruction),
      )
      .subscribe({
        next: (profile) => this.profile.set(profile),
        error: (e: ApiError) => this.error.set(e.message),
      });
  }
}
