import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { UserDetailPage } from './detail-utilisateur-page';
import { UserDetail } from './utilisateurs.model';
import { UsersService } from './utilisateurs.service';

const teacher: UserDetail = {
  id: 'u1',
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Ndiaye',
  role: 'TEACHER',
  active: true,
  mustChangePassword: true,
  createdAt: '2026-12-10T08:00:00.000Z',
  updatedAt: '2026-12-10T09:30:00.000Z',
  teacher: { phone: '770001122' },
};

describe('DetailUtilisateurPage', () => {
  const create = (find: () => Observable<UserDetail>, role = 'TEACHER') => {
    return montrer(find, role).text;
  };

  const montrer = (find: () => Observable<UserDetail>, role = 'TEACHER') => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: UsersService, useValue: { find } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { role }, paramMap: new Map([['id', 'u1']]) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(UserDetailPage);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    return { fixture, racine, text: racine.textContent ?? '' };
  };

  it("affiche la fiche d'un professeur avec ses sections liées", () => {
    const text = create(() => of(teacher));

    expect(text).toContain('Awa Ndiaye');
    expect(text).toContain('770001122');
    expect(text).toContain('10/12/2026 09:30');
    expect(text).toContain('Cours');
    expect(text).toContain('Pointages');
    expect(text).toContain('Facturation');
  });

  it('change de contenu quand on choisit un onglet', () => {
    const { fixture, racine } = montrer(() => of(teacher));
    const onglet = (lastName: string) =>
      Array.from(racine.querySelectorAll<HTMLElement>('[role="tab"]')).find((o) =>
        o.textContent?.includes(lastName),
      );

    expect(racine.querySelector('[role="tabpanel"]')?.textContent).toContain('770001122');

    onglet('Facturation')?.click();
    fixture.detectChanges();

    const panneau = racine.querySelector('[role="tabpanel"]')?.textContent ?? '';
    expect(panneau).not.toContain('770001122');
    expect(panneau).toContain('relevés mensuels');
    expect(onglet('Facturation')?.getAttribute('aria-selected')).toBe('true');
  });

  it('permet de naviguer entre onglets avec les flèches', () => {
    const { fixture, racine } = montrer(() => of(teacher));
    const first = racine.querySelector<HTMLElement>('[role="tab"]');

    first?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();

    expect(racine.querySelector('[role="tabpanel"]')?.textContent).toContain('cours enseignés');
  });

  it("n'affiche ni téléphone ni sections liées pour un gestionnaire", () => {
    const text = create(() => of({ ...teacher, role: 'MANAGER', teacher: null }), 'MANAGER');

    expect(text).toContain('Awa Ndiaye');
    expect(text).not.toContain('Téléphone');
    expect(text).not.toContain('Facturation');
    expect(text).not.toContain('Pointages');
  });

  it("affiche l'erreur quand la fiche ne se charge pas", () => {
    const text = create(() =>
      throwError(() => new ApiError('USER_NOT_FOUND', 'Utilisateur introuvable')),
    );

    expect(text).toContain('Utilisateur introuvable');
  });
});
