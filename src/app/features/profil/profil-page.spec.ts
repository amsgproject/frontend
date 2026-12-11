import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ClientGraphql, ApiError } from '../../core/api/client-graphql';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { ProfilePage } from './profil-page';

const teacher = {
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Diop',
  role: 'TEACHER',
  createdAt: '2026-12-01T08:00:00.000Z',
  teacher: { phone: '770001122' },
};

describe('ProfilPage', () => {
  const monter = (response: () => Observable<unknown>, auth: Record<string, unknown> = {}) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ClientGraphql, useValue: { run: response } },
        { provide: AuthenticationService, useValue: auth },
      ],
    });
    const fixture = TestBed.createComponent(ProfilePage);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    const saisir = (id: string, value: string) => {
      const champ = racine.querySelector<HTMLInputElement>(`#${id}`)!;
      champ.value = value;
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const send = () => {
      racine.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    const onglet = (titre: string) => {
      Array.from(racine.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
        .find((b) => b.textContent?.includes(titre))!
        .click();
      fixture.detectChanges();
    };
    return { fixture, racine, saisir, send, onglet };
  };

  it('affiche l’en-tête du compte et la fiche du professeur', () => {
    const { racine } = monter(() => of({ me: teacher }));
    const text = racine.textContent ?? '';

    expect(text).toContain('Awa Diop');
    expect(text).toContain('Professeur');
    expect(text).toContain('AD');
    expect(text).toContain('770001122');
  });

  it('n’affiche pas de fiche pour un compte sans fiche professeur', () => {
    const { racine } = monter(() => of({ me: { ...teacher, role: 'ADMIN', teacher: null } }));

    expect(racine.textContent).toContain('Administrateur');
    expect(racine.textContent).not.toContain('Taux horaire');
  });

  it('affiche le message d’erreur de l’API', () => {
    const { racine } = monter(() => throwError(() => new ApiError('FORBIDDEN', 'Accès refusé')));

    expect(racine.textContent).toContain('Accès refusé');
  });

  it('propose deux onglets et passe de l’un à l’autre', () => {
    const { racine, onglet } = monter(() => of({ me: teacher }));

    expect(racine.querySelector('#profil-prenom')).not.toBeNull();
    onglet('Mot de passe');

    expect(racine.querySelector('#profil-prenom')).toBeNull();
    expect(racine.textContent).toContain('Mot de passe actuel');
  });

  describe('onglet Informations', () => {
    it('enregistre le prénom et le nom sans demander de mot de passe', () => {
      const updateMyProfile = vi.fn().mockReturnValue(of({}));
      const { racine, saisir, send } = monter(() => of({ me: teacher }), {
        updateMyProfile,
      });

      saisir('profil-prenom', 'Fatou');
      send();

      expect(updateMyProfile).toHaveBeenCalledWith({
        firstName: 'Fatou',
        lastName: 'Diop',
        email: 'awa@ecole.sn',
      });
      expect(racine.querySelector('#profil-confirmation')).toBeNull();
      expect(racine.textContent).toContain('Votre profil a été mis à jour');
    });

    it('désactive « Enregistrer » tant que rien n’a changé', () => {
      const { racine } = monter(() => of({ me: teacher }), {});

      expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    });

    it('exige le mot de passe actuel pour changer d’e-mail', () => {
      const updateMyProfile = vi.fn().mockReturnValue(of({}));
      const { racine, saisir, send } = monter(() => of({ me: teacher }), {
        updateMyProfile,
      });

      saisir('profil-email', 'nouveau@ecole.sn');
      expect(racine.querySelector('#profil-confirmation')).not.toBeNull();
      send();
      expect(updateMyProfile).not.toHaveBeenCalled();

      saisir('profil-confirmation', 'Mon-Mot-De-Passe-2026');
      send();
      expect(updateMyProfile).toHaveBeenCalledWith({
        firstName: 'Awa',
        lastName: 'Diop',
        email: 'nouveau@ecole.sn',
        currentPassword: 'Mon-Mot-De-Passe-2026',
      });
    });

    it('affiche l’erreur quand l’adresse est déjà utilisée', () => {
      const updateMyProfile = vi
        .fn()
        .mockReturnValue(
          throwError(
            () => new ApiError('EMAIL_ALREADY_USED', 'Cette adresse e-mail est déjà utilisée'),
          ),
        );
      const { racine, saisir, send } = monter(() => of({ me: teacher }), {
        updateMyProfile,
      });

      saisir('profil-email', 'pris@ecole.sn');
      saisir('profil-confirmation', 'Mon-Mot-De-Passe-2026');
      send();

      expect(racine.querySelector('[role="alert"]')?.textContent).toContain('déjà utilisée');
    });
  });

  describe('onglet Mot de passe', () => {
    it('change le mot de passe puis confirme', () => {
      const changeMyPassword = vi.fn().mockReturnValue(of({}));
      const { racine, saisir, send, onglet } = monter(() => of({ me: teacher }), {
        changeMyPassword,
      });
      onglet('Mot de passe');

      saisir('mdp-ancien', 'Ancien-Mot-De-Passe-1');
      saisir('mdp-nouveau', 'Nouveau-Solide-2026');
      saisir('mdp-confirmation', 'Nouveau-Solide-2026');
      send();

      expect(changeMyPassword).toHaveBeenCalledWith('Ancien-Mot-De-Passe-1', 'Nouveau-Solide-2026');
      expect(racine.textContent).toContain('Votre mot de passe a été modifié');
    });

    it('refuse deux saisies différentes sans appeler l’API', () => {
      const changeMyPassword = vi.fn();
      const { saisir, send, onglet } = monter(() => of({ me: teacher }), {
        changeMyPassword,
      });
      onglet('Mot de passe');

      saisir('mdp-ancien', 'Ancien-Mot-De-Passe-1');
      saisir('mdp-nouveau', 'Nouveau-Solide-2026');
      saisir('mdp-confirmation', 'Autre-Chose-Solide-9');
      send();

      expect(changeMyPassword).not.toHaveBeenCalled();
    });

    it('affiche la raison quand le mot de passe est refusé', () => {
      const changeMyPassword = vi.fn().mockReturnValue(
        throwError(
          () =>
            new ApiError('WEAK_PASSWORD', 'faible', {
              detail: 'Mot de passe trop courant',
            }),
        ),
      );
      const { racine, saisir, send, onglet } = monter(() => of({ me: teacher }), {
        changeMyPassword,
      });
      onglet('Mot de passe');

      saisir('mdp-ancien', 'Ancien-Mot-De-Passe-1');
      saisir('mdp-nouveau', 'MotDePasse1234');
      saisir('mdp-confirmation', 'MotDePasse1234');
      send();

      expect(racine.querySelector('[role="alert"]')?.textContent).toContain('trop courant');
    });
  });
});
