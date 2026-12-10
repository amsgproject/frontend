import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ClientGraphql, ErreurApi } from '../../core/api/client-graphql';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { ProfilPage } from './profil-page';

const professeur = {
  email: 'awa@ecole.sn',
  prenom: 'Awa',
  nom: 'Diop',
  role: 'PROFESSEUR',
  creeLe: '2026-12-01T08:00:00.000Z',
  professeur: { telephone: '770001122' },
};

describe('ProfilPage', () => {
  const monter = (reponse: () => Observable<unknown>, auth: Record<string, unknown> = {}) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ClientGraphql, useValue: { executer: reponse } },
        { provide: ServiceAuthentification, useValue: auth },
      ],
    });
    const fixture = TestBed.createComponent(ProfilPage);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    const saisir = (id: string, valeur: string) => {
      const champ = racine.querySelector<HTMLInputElement>(`#${id}`)!;
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const envoyer = () => {
      racine.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    const onglet = (titre: string) => {
      Array.from(racine.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
        .find((b) => b.textContent?.includes(titre))!
        .click();
      fixture.detectChanges();
    };
    return { fixture, racine, saisir, envoyer, onglet };
  };

  it('affiche l’en-tête du compte et la fiche du professeur', () => {
    const { racine } = monter(() => of({ moi: professeur }));
    const texte = racine.textContent ?? '';

    expect(texte).toContain('Awa Diop');
    expect(texte).toContain('Professeur');
    expect(texte).toContain('AD');
    expect(texte).toContain('770001122');
  });

  it('n’affiche pas de fiche pour un compte sans fiche professeur', () => {
    const { racine } = monter(() =>
      of({ moi: { ...professeur, role: 'ADMIN', professeur: null } }),
    );

    expect(racine.textContent).toContain('Administrateur');
    expect(racine.textContent).not.toContain('Taux horaire');
  });

  it('affiche le message d’erreur de l’API', () => {
    const { racine } = monter(() => throwError(() => new ErreurApi('INTERDIT', 'Accès refusé')));

    expect(racine.textContent).toContain('Accès refusé');
  });

  it('propose deux onglets et passe de l’un à l’autre', () => {
    const { racine, onglet } = monter(() => of({ moi: professeur }));

    expect(racine.querySelector('#profil-prenom')).not.toBeNull();
    onglet('Mot de passe');

    expect(racine.querySelector('#profil-prenom')).toBeNull();
    expect(racine.textContent).toContain('Mot de passe actuel');
  });

  describe('onglet Informations', () => {
    it('enregistre le prénom et le nom sans demander de mot de passe', () => {
      const modifierMonProfil = vi.fn().mockReturnValue(of({}));
      const { racine, saisir, envoyer } = monter(() => of({ moi: professeur }), {
        modifierMonProfil,
      });

      saisir('profil-prenom', 'Fatou');
      envoyer();

      expect(modifierMonProfil).toHaveBeenCalledWith({
        prenom: 'Fatou',
        nom: 'Diop',
        email: 'awa@ecole.sn',
      });
      expect(racine.querySelector('#profil-confirmation')).toBeNull();
      expect(racine.textContent).toContain('Votre profil a été mis à jour');
    });

    it('désactive « Enregistrer » tant que rien n’a changé', () => {
      const { racine } = monter(() => of({ moi: professeur }), {});

      expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    });

    it('exige le mot de passe actuel pour changer d’e-mail', () => {
      const modifierMonProfil = vi.fn().mockReturnValue(of({}));
      const { racine, saisir, envoyer } = monter(() => of({ moi: professeur }), {
        modifierMonProfil,
      });

      saisir('profil-email', 'nouveau@ecole.sn');
      expect(racine.querySelector('#profil-confirmation')).not.toBeNull();
      envoyer();
      expect(modifierMonProfil).not.toHaveBeenCalled();

      saisir('profil-confirmation', 'Mon-Mot-De-Passe-2026');
      envoyer();
      expect(modifierMonProfil).toHaveBeenCalledWith({
        prenom: 'Awa',
        nom: 'Diop',
        email: 'nouveau@ecole.sn',
        motDePasseActuel: 'Mon-Mot-De-Passe-2026',
      });
    });

    it('affiche l’erreur quand l’adresse est déjà utilisée', () => {
      const modifierMonProfil = vi
        .fn()
        .mockReturnValue(
          throwError(
            () => new ErreurApi('EMAIL_DEJA_UTILISE', 'Cette adresse e-mail est déjà utilisée'),
          ),
        );
      const { racine, saisir, envoyer } = monter(() => of({ moi: professeur }), {
        modifierMonProfil,
      });

      saisir('profil-email', 'pris@ecole.sn');
      saisir('profil-confirmation', 'Mon-Mot-De-Passe-2026');
      envoyer();

      expect(racine.querySelector('[role="alert"]')?.textContent).toContain('déjà utilisée');
    });
  });

  describe('onglet Mot de passe', () => {
    it('change le mot de passe puis confirme', () => {
      const changerMonMotDePasse = vi.fn().mockReturnValue(of({}));
      const { racine, saisir, envoyer, onglet } = monter(() => of({ moi: professeur }), {
        changerMonMotDePasse,
      });
      onglet('Mot de passe');

      saisir('mdp-ancien', 'Ancien-Mot-De-Passe-1');
      saisir('mdp-nouveau', 'Nouveau-Solide-2026');
      saisir('mdp-confirmation', 'Nouveau-Solide-2026');
      envoyer();

      expect(changerMonMotDePasse).toHaveBeenCalledWith(
        'Ancien-Mot-De-Passe-1',
        'Nouveau-Solide-2026',
      );
      expect(racine.textContent).toContain('Votre mot de passe a été modifié');
    });

    it('refuse deux saisies différentes sans appeler l’API', () => {
      const changerMonMotDePasse = vi.fn();
      const { saisir, envoyer, onglet } = monter(() => of({ moi: professeur }), {
        changerMonMotDePasse,
      });
      onglet('Mot de passe');

      saisir('mdp-ancien', 'Ancien-Mot-De-Passe-1');
      saisir('mdp-nouveau', 'Nouveau-Solide-2026');
      saisir('mdp-confirmation', 'Autre-Chose-Solide-9');
      envoyer();

      expect(changerMonMotDePasse).not.toHaveBeenCalled();
    });

    it('affiche la raison quand le mot de passe est refusé', () => {
      const changerMonMotDePasse = vi.fn().mockReturnValue(
        throwError(
          () =>
            new ErreurApi('MOT_DE_PASSE_FAIBLE', 'faible', {
              detail: 'Mot de passe trop courant',
            }),
        ),
      );
      const { racine, saisir, envoyer, onglet } = monter(() => of({ moi: professeur }), {
        changerMonMotDePasse,
      });
      onglet('Mot de passe');

      saisir('mdp-ancien', 'Ancien-Mot-De-Passe-1');
      saisir('mdp-nouveau', 'MotDePasse1234');
      saisir('mdp-confirmation', 'MotDePasse1234');
      envoyer();

      expect(racine.querySelector('[role="alert"]')?.textContent).toContain('trop courant');
    });
  });
});
