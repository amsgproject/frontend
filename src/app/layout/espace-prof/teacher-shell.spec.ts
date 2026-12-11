import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoggedInUser } from '../../core/auth/auth.model';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { TeacherShell } from './teacher-shell';

const teacher = {
  id: 'u1',
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Diop',
  role: 'TEACHER',
  mustChangePassword: false,
  permissions: '[]',
} as LoggedInUser;

describe('TeacherShell', () => {
  const show = (logout = vi.fn()) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthenticationService,
          useValue: { user: signal(teacher), loggedIn: () => true, logout },
        },
      ],
    });
    const fixture = TestBed.createComponent(TeacherShell);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('affiche le professeur, ses initiales et les quatre onglets', () => {
    const root = show();

    expect(root.textContent).toContain('Awa Diop');
    expect(root.textContent).toContain('Espace professeur');
    expect(root.textContent).toContain('AD');
    const links = Array.from(root.querySelectorAll('nav a')).map((a) => a.getAttribute('href'));
    expect(links).toEqual([
      '/prof/scanner',
      '/prof/pointages',
      '/prof/facturation',
      '/prof/profil',
    ]);
  });

  it('se déconnecte depuis le bouton de l’en-tête', () => {
    const logout = vi.fn().mockReturnValue({ subscribe: () => undefined });
    const root = show(logout);

    root.querySelector<HTMLButtonElement>('button[aria-label="Se déconnecter"]')?.click();

    expect(logout).toHaveBeenCalled();
  });
});
