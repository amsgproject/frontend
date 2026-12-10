import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { ServiceAuthentification } from '../../core/auth/service-authentification';
import { ChangerMotDePassePage } from './changer-mot-de-passe-page';
import { ConnexionPage } from './connexion-page';
import { MotDePasseOubliePage } from './mot-de-passe-oublie-page';
import { ReinitialiserMotDePassePage } from './reinitialiser-mot-de-passe-page';

const utilisateur = { id: 'u1', doitChangerMotDePasse: false };

function monter<T>(page: new () => T, auth: object, route: object = {}) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ServiceAuthentification, useValue: auth },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap({}), fragment: null, ...route } },
      },
    ],
  });
  const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const fixture = TestBed.createComponent(page);
  fixture.detectChanges();
  const racine = fixture.nativeElement as HTMLElement;
  const saisir = (id: string, valeur: string) => {
    const champ = racine.querySelector<HTMLInputElement>(`#${id}`)!;
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
  };
  const envoyer = () => {
    racine.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  return { fixture, racine, saisir, envoyer, navigation };
}

describe('ConnexionPage', () => {
  it('n’appelle pas l’API tant que le formulaire est incomplet', () => {
    const connexion = vi.fn();
    const { envoyer, racine } = monter(ConnexionPage, { connexion });

    envoyer();

    expect(connexion).not.toHaveBeenCalled();
    expect(racine.textContent).toContain('Saisissez votre adresse e-mail');
  });

  it('connecte puis ouvre le tableau de bord', () => {
    const connexion = vi.fn().mockReturnValue(of(utilisateur));
    const { saisir, envoyer, navigation } = monter(ConnexionPage, { connexion });

    saisir('email', ' awa@ecole.sn ');
    saisir('motDePasse', 'secret');
    envoyer();

    expect(connexion).toHaveBeenCalledWith('awa@ecole.sn', 'secret');
    expect(navigation).toHaveBeenCalledWith('/dashboard');
  });

  it('revient sur la page demandée avant la connexion', () => {
    const connexion = vi.fn().mockReturnValue(of(utilisateur));
    const { saisir, envoyer, navigation } = monter(
      ConnexionPage,
      { connexion },
      { queryParamMap: convertToParamMap({ retour: '/pointages' }) },
    );

    saisir('email', 'awa@ecole.sn');
    saisir('motDePasse', 'secret');
    envoyer();

    expect(navigation).toHaveBeenCalledWith('/pointages');
  });

  it.each(['https://evil.example', '//evil.example'])(
    'ignore une redirection vers un autre site (%s)',
    (retour) => {
      const connexion = vi.fn().mockReturnValue(of(utilisateur));
      const { saisir, envoyer, navigation } = monter(
        ConnexionPage,
        { connexion },
        { queryParamMap: convertToParamMap({ retour }) },
      );

      saisir('email', 'awa@ecole.sn');
      saisir('motDePasse', 'secret');
      envoyer();

      expect(navigation).toHaveBeenCalledWith('/dashboard');
    },
  );

  it('envoie vers le changement de mot de passe quand il est obligatoire', () => {
    const connexion = vi.fn().mockReturnValue(of({ ...utilisateur, doitChangerMotDePasse: true }));
    const { saisir, envoyer, navigation } = monter(ConnexionPage, { connexion });

    saisir('email', 'awa@ecole.sn');
    saisir('motDePasse', 'temporaire');
    envoyer();

    expect(navigation).toHaveBeenCalledWith('/changer-mot-de-passe');
  });

  it('affiche le message de l’API et réactive le bouton en cas d’échec', () => {
    const connexion = vi
      .fn()
      .mockReturnValue(
        throwError(
          () => new ErreurApi('IDENTIFIANTS_INVALIDES', 'Adresse e-mail ou mot de passe incorrect'),
        ),
      );
    const { saisir, envoyer, racine } = monter(ConnexionPage, { connexion });

    saisir('email', 'awa@ecole.sn');
    saisir('motDePasse', 'faux');
    envoyer();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('incorrect');
    expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
  });

  it('indique le délai quand la limite de tentatives est atteinte', () => {
    const connexion = vi
      .fn()
      .mockReturnValue(
        throwError(() => new ErreurApi('TROP_DE_REQUETES', 'trop', { reessayerDansSecondes: 42 })),
      );
    const { saisir, envoyer, racine } = monter(ConnexionPage, { connexion });

    saisir('email', 'awa@ecole.sn');
    saisir('motDePasse', 'faux');
    envoyer();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('42 secondes');
  });

  it('désactive le bouton pendant la connexion', () => {
    const attente = new Subject<unknown>();
    const connexion = vi.fn().mockReturnValue(attente as Observable<unknown>);
    const { saisir, envoyer, racine } = monter(ConnexionPage, { connexion });

    saisir('email', 'awa@ecole.sn');
    saisir('motDePasse', 'secret');
    envoyer();

    expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  });

  it('permet d’afficher le mot de passe puis de le masquer', () => {
    const { fixture, racine } = monter(ConnexionPage, { connexion: vi.fn() });
    const champ = () => racine.querySelector<HTMLInputElement>('#motDePasse')!;
    const bascule = () =>
      racine.querySelector<HTMLButtonElement>('button[aria-label*="mot de passe"]')!;

    expect(champ().type).toBe('password');
    bascule().click();
    fixture.detectChanges();
    expect(champ().type).toBe('text');
  });
});

describe('MotDePasseOubliePage', () => {
  it('affiche toujours le même message, que le compte existe ou non', () => {
    const demanderReinitialisation = vi.fn().mockReturnValue(of(undefined));
    const { saisir, envoyer, racine } = monter(MotDePasseOubliePage, { demanderReinitialisation });

    saisir('email', ' inconnu@ecole.sn ');
    envoyer();

    expect(demanderReinitialisation).toHaveBeenCalledWith('inconnu@ecole.sn');
    expect(racine.querySelector('[role="status"]')?.textContent).toContain(
      'Si un compte existe pour cette adresse',
    );
  });

  it('refuse une adresse invalide sans appeler l’API', () => {
    const demanderReinitialisation = vi.fn();
    const { saisir, envoyer } = monter(MotDePasseOubliePage, { demanderReinitialisation });

    saisir('email', 'pas-un-email');
    envoyer();

    expect(demanderReinitialisation).not.toHaveBeenCalled();
  });
});

describe('ReinitialiserMotDePassePage', () => {
  it('lit le jeton dans le fragment de l’URL puis le retire de l’adresse', () => {
    const { fixture } = monter(ReinitialiserMotDePassePage, {}, { fragment: 'jeton=abc123' });

    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith([], {
      fragment: undefined,
      replaceUrl: true,
    });
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).not.toBeNull();
  });

  it('propose de redemander un lien quand le jeton manque', () => {
    const { racine } = monter(ReinitialiserMotDePassePage, {}, { fragment: null });

    expect(racine.querySelector('form')).toBeNull();
    expect(racine.textContent).toContain('incomplet ou invalide');
  });

  it('refuse deux mots de passe différents', () => {
    const reinitialiser = vi.fn();
    const { saisir, envoyer } = monter(
      ReinitialiserMotDePassePage,
      { reinitialiser },
      { fragment: 'jeton=abc123' },
    );

    saisir('nouveau', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-2');
    envoyer();

    expect(reinitialiser).not.toHaveBeenCalled();
  });

  it('refuse un mot de passe trop court', () => {
    const reinitialiser = vi.fn();
    const { saisir, envoyer } = monter(
      ReinitialiserMotDePassePage,
      { reinitialiser },
      { fragment: 'jeton=abc123' },
    );

    saisir('nouveau', 'court');
    saisir('confirmation', 'court');
    envoyer();

    expect(reinitialiser).not.toHaveBeenCalled();
  });

  it('envoie le jeton et le nouveau mot de passe puis confirme', () => {
    const reinitialiser = vi.fn().mockReturnValue(of(undefined));
    const { saisir, envoyer, racine } = monter(
      ReinitialiserMotDePassePage,
      { reinitialiser },
      { fragment: 'jeton=abc123' },
    );

    saisir('nouveau', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    envoyer();

    expect(reinitialiser).toHaveBeenCalledWith('abc123', 'Un-Mot-De-Passe-Solide-1');
    expect(racine.textContent).toContain('Votre mot de passe a été modifié');
  });

  it('affiche l’erreur quand le lien est expiré', () => {
    const reinitialiser = vi
      .fn()
      .mockReturnValue(
        throwError(
          () =>
            new ErreurApi(
              'JETON_REINITIALISATION_INVALIDE',
              'Ce lien de réinitialisation est invalide ou expiré',
            ),
        ),
      );
    const { saisir, envoyer, racine } = monter(
      ReinitialiserMotDePassePage,
      { reinitialiser },
      { fragment: 'jeton=abc123' },
    );

    saisir('nouveau', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    envoyer();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('invalide ou expiré');
  });
});

describe('ChangerMotDePassePage', () => {
  const auth = (doitChanger: boolean, changer = vi.fn().mockReturnValue(of(utilisateur))) => ({
    utilisateur: signal({ doitChangerMotDePasse: doitChanger }),
    changerMonMotDePasse: changer,
    deconnexion: () => of(undefined),
  });

  it('explique que le mot de passe est temporaire à la première connexion', () => {
    const { racine } = monter(ChangerMotDePassePage, auth(true));

    expect(racine.textContent).toContain('Choisissez votre mot de passe');
    expect(racine.textContent).toContain('Se déconnecter');
  });

  it('sert aussi de page « changer mon mot de passe »', () => {
    const { racine } = monter(ChangerMotDePassePage, auth(false));

    expect(racine.textContent).toContain('Changer mon mot de passe');
    expect(racine.textContent).toContain('Mot de passe actuel');
  });

  it('ne demande pas le mot de passe temporaire au premier changement', () => {
    const changer = vi.fn().mockReturnValue(of(utilisateur));
    const { saisir, envoyer, racine, navigation } = monter(
      ChangerMotDePassePage,
      auth(true, changer),
    );

    expect(racine.querySelector('#ancien')).toBeNull();
    saisir('nouveau', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    envoyer();

    expect(changer).toHaveBeenCalledWith(null, 'Un-Mot-De-Passe-Solide-1');
    expect(navigation).toHaveBeenCalledWith('/dashboard');
  });

  it('exige l’ancien mot de passe quand le changement est volontaire', () => {
    const changer = vi.fn().mockReturnValue(of(utilisateur));
    const { saisir, envoyer } = monter(ChangerMotDePassePage, auth(false, changer));

    saisir('nouveau', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    envoyer();
    expect(changer).not.toHaveBeenCalled();

    saisir('ancien', 'Actuel-Solide-2026');
    envoyer();
    expect(changer).toHaveBeenCalledWith('Actuel-Solide-2026', 'Un-Mot-De-Passe-Solide-1');
  });

  it('affiche la raison du refus d’un mot de passe faible', () => {
    const changer = vi
      .fn()
      .mockReturnValue(
        throwError(
          () =>
            new ErreurApi('MOT_DE_PASSE_FAIBLE', 'faible', { detail: 'Mot de passe trop courant' }),
        ),
      );
    const { saisir, envoyer, racine } = monter(ChangerMotDePassePage, auth(false, changer));

    saisir('ancien', 'Actuel-Solide-2026');
    saisir('nouveau', 'MotDePasse1234');
    saisir('confirmation', 'MotDePasse1234');
    envoyer();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain(
      'Mot de passe trop courant',
    );
  });
});
