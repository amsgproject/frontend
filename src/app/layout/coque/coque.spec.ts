import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoggedInUser } from '../../core/auth/auth.model';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { Coque } from './coque';

const user = (permissions: object[], override: Partial<LoggedInUser> = {}) =>
  ({
    id: 'u1',
    email: 'awa@ecole.sn',
    firstName: 'Awa',
    lastName: 'Diop',
    role: 'ADMIN',
    mustChangePassword: false,
    permissions: JSON.stringify(permissions),
    ...override,
  }) as LoggedInUser;

describe('Coque', () => {
  const afficher = (current: LoggedInUser) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthenticationService,
          useValue: {
            user: signal(current),
            loggedIn: () => true,
            logout: () => ({ subscribe: () => undefined }),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(Coque);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  };

  it("affiche l'utilisateur connecté et tout le menu à un administrateur", () => {
    const text = afficher(user([{ action: 'manage', subject: 'all' }]));

    expect(text).toContain('Awa Diop');
    expect(text).toContain('awa@ecole.sn');
    for (const input of [
      'Tableau de bord',
      'Professeurs',
      'Terminaux',
      'Gestionnaires',
      'Facturation',
    ]) {
      expect(text).toContain(input);
    }
  });

  it('montre les professeurs en lecture seule à un gestionnaire', () => {
    const text = afficher(
      user([{ action: 'read', subject: ['Teacher', 'Course'] }], {
        role: 'MANAGER',
      }),
    );

    expect(text).toContain('Professeurs');
    expect(text).not.toContain('Gestionnaires');
    expect(text).not.toContain('Terminaux');
  });

  it("masque les entrées qu'un professeur n'a pas le droit de voir", () => {
    const text = afficher(
      user([{ action: 'read', subject: ['TeachingSession', 'Clocking', 'Invoice'] }], {
        role: 'TEACHER',
      }),
    );

    expect(text).toContain('Pointages');
    expect(text).toContain('Facturation');
    expect(text).not.toContain('Professeurs');
    expect(text).not.toContain('Terminaux');
    expect(text).not.toContain('Gestionnaires');
    expect(text).not.toContain('Paramétrage');
  });
});
