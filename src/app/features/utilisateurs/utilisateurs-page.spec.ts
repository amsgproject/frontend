import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { UsersPageData, User } from './utilisateurs.model';
import { UsersPage } from './utilisateurs-page';
import { UsersService } from './utilisateurs.service';

const awa: User = {
  id: 'u1',
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Ndiaye',
  role: 'TEACHER',
  active: true,
  mustChangePassword: true,
  createdAt: '2026-12-10T08:00:00.000Z',
};

describe('UtilisateursPage', () => {
  const createPage = (list: () => Observable<UsersPageData>, extra: object = {}) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: UsersService, useValue: { list, ...extra } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { role: 'TEACHER' } } } },
      ],
    });
    const fixture = TestBed.createComponent(UsersPage);
    fixture.detectChanges();
    return fixture;
  };

  const text = (fixture: ReturnType<typeof createPage>) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('affiche les utilisateurs reçus', () => {
    const fixture = createPage(() => of({ elements: [awa], total: 1 }));

    expect(text(fixture)).toContain('Awa Ndiaye');
    expect(text(fixture)).toContain('awa@ecole.sn');
    expect(text(fixture)).toContain('Professeurs');
    expect(text(fixture)).toContain('Mot de passe temporaire');
  });

  it("affiche l'état vide quand il n'y a aucun compte", () => {
    const fixture = createPage(() => of({ elements: [], total: 0 }));

    expect(text(fixture)).toContain('Aucun professeur pour le moment');
  });

  it("affiche l'erreur de l'API avec un bouton pour réessayer", () => {
    const list = vi
      .fn()
      .mockReturnValueOnce(
        throwError(() => new ApiError('RESEAU', 'Impossible de joindre le serveur')),
      )
      .mockReturnValue(of({ elements: [awa], total: 1 }));
    const fixture = createPage(list);

    expect(text(fixture)).toContain('Impossible de joindre le serveur');

    const bouton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Réessayer'));
    bouton?.click();
    fixture.detectChanges();

    expect(text(fixture)).toContain('Awa Ndiaye');
  });

  it("confirme l'envoi du courriel après une création réussie", () => {
    const create = vi.fn().mockReturnValue(of({ user: awa, emailSent: true }));
    const fixture = createPage(() => of({ elements: [], total: 0 }), { create });
    const page = fixture.componentInstance as unknown as {
      open: (d: unknown) => void;
      save: (s: unknown) => void;
    };

    page.open({ type: 'creation' });
    page.save({ email: 'awa@ecole.sn', firstName: 'Awa', lastName: 'Ndiaye', role: 'TEACHER' });
    fixture.detectChanges();

    expect(create).toHaveBeenCalledOnce();
    expect(text(fixture)).toContain('a été envoyé à');
    expect(text(fixture)).not.toContain('Temporaire');
  });

  it("affiche l'erreur du serveur dans la fenêtre quand la création échoue", () => {
    const create = vi
      .fn()
      .mockReturnValue(throwError(() => new ApiError('EMAIL_ALREADY_USED', 'E-mail déjà utilisé')));
    const fixture = createPage(() => of({ elements: [], total: 0 }), { create });
    const page = fixture.componentInstance as unknown as {
      open: (d: unknown) => void;
      save: (s: unknown) => void;
    };

    page.open({ type: 'creation' });
    page.save({ email: 'awa@ecole.sn', firstName: 'Awa', lastName: 'Ndiaye', role: 'TEACHER' });
    fixture.detectChanges();

    expect(text(fixture)).toContain('E-mail déjà utilisé');
    expect(text(fixture)).not.toContain('Temporaire');
  });
});
