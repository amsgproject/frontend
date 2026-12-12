import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { AuthenticationService } from '../../core/auth/service-authentification';
import { ChangePasswordPage } from './changer-mot-de-passe-page';
import { LoginPage } from './connexion-page';
import { ForgotPasswordPage } from './mot-de-passe-oublie-page';
import { ResetPasswordPage } from './reinitialiser-mot-de-passe-page';

const user = { id: 'u1', mustChangePassword: false };

function monter<T>(page: new () => T, auth: object, route: object = {}) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthenticationService, useValue: auth },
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
  const saisir = (id: string, value: string) => {
    const champ = racine.querySelector<HTMLInputElement>(`#${id}`)!;
    champ.value = value;
    champ.dispatchEvent(new Event('input'));
  };
  const send = () => {
    racine.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  return { fixture, racine, saisir, send, navigation };
}

describe('ConnexionPage', () => {
  it('n’appelle pas l’API tant que le formulaire est incomplet', () => {
    const login = vi.fn();
    const { send, racine } = monter(LoginPage, { login });

    send();

    expect(login).not.toHaveBeenCalled();
    expect(racine.textContent).toContain('Saisissez votre adresse e-mail');
  });

  it('connecte puis ouvre le tableau de bord', () => {
    const login = vi.fn().mockReturnValue(of(user));
    const { saisir, send, navigation } = monter(LoginPage, { login });

    saisir('email', ' awa@ecole.sn ');
    saisir('password', 'secret');
    send();

    expect(login).toHaveBeenCalledWith('awa@ecole.sn', 'secret');
    expect(navigation).toHaveBeenCalledWith('/dashboard');
  });

  it('revient sur la page demandée avant la connexion', () => {
    const login = vi.fn().mockReturnValue(of(user));
    const { saisir, send, navigation } = monter(
      LoginPage,
      { login },
      { queryParamMap: convertToParamMap({ retour: '/pointages' }) },
    );

    saisir('email', 'awa@ecole.sn');
    saisir('password', 'secret');
    send();

    expect(navigation).toHaveBeenCalledWith('/pointages');
  });

  it.each(['https://evil.example', '//evil.example'])(
    'ignore une redirection vers un autre site (%s)',
    (retour) => {
      const login = vi.fn().mockReturnValue(of(user));
      const { saisir, send, navigation } = monter(
        LoginPage,
        { login },
        { queryParamMap: convertToParamMap({ retour }) },
      );

      saisir('email', 'awa@ecole.sn');
      saisir('password', 'secret');
      send();

      expect(navigation).toHaveBeenCalledWith('/dashboard');
    },
  );

  it('envoie vers le changement de mot de passe quand il est obligatoire', () => {
    const login = vi.fn().mockReturnValue(of({ ...user, mustChangePassword: true }));
    const { saisir, send, navigation } = monter(LoginPage, { login });

    saisir('email', 'awa@ecole.sn');
    saisir('password', 'temporaire');
    send();

    expect(navigation).toHaveBeenCalledWith('/changer-mot-de-passe');
  });

  it('affiche le message de l’API et réactive le bouton en cas d’échec', () => {
    const login = vi
      .fn()
      .mockReturnValue(
        throwError(
          () => new ApiError('INVALID_CREDENTIALS', 'Adresse e-mail ou mot de passe incorrect'),
        ),
      );
    const { saisir, send, racine } = monter(LoginPage, { login });

    saisir('email', 'awa@ecole.sn');
    saisir('password', 'faux');
    send();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('incorrect');
    expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
  });

  it('indique le délai quand la limite de tentatives est atteinte', () => {
    const login = vi
      .fn()
      .mockReturnValue(
        throwError(() => new ApiError('TOO_MANY_REQUESTS', 'trop', { retryInSeconds: 42 })),
      );
    const { saisir, send, racine } = monter(LoginPage, { login });

    saisir('email', 'awa@ecole.sn');
    saisir('password', 'faux');
    send();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('42 secondes');
  });

  it('désactive le bouton pendant la connexion', () => {
    const pending = new Subject<unknown>();
    const login = vi.fn().mockReturnValue(pending as Observable<unknown>);
    const { saisir, send, racine } = monter(LoginPage, { login });

    saisir('email', 'awa@ecole.sn');
    saisir('password', 'secret');
    send();

    expect(racine.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
  });

  it('permet d’afficher le mot de passe puis de le masquer', () => {
    const { fixture, racine } = monter(LoginPage, { login: vi.fn() });
    const champ = () => racine.querySelector<HTMLInputElement>('#password')!;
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
    const requestReset = vi.fn().mockReturnValue(of(undefined));
    const { saisir, send, racine } = monter(ForgotPasswordPage, { requestReset });

    saisir('email', ' inconnu@ecole.sn ');
    send();

    expect(requestReset).toHaveBeenCalledWith('inconnu@ecole.sn');
    expect(racine.querySelector('[role="status"]')?.textContent).toContain(
      'Si un compte existe pour cette adresse',
    );
  });

  it('refuse une adresse invalide sans appeler l’API', () => {
    const requestReset = vi.fn();
    const { saisir, send } = monter(ForgotPasswordPage, { requestReset });

    saisir('email', 'pas-un-email');
    send();

    expect(requestReset).not.toHaveBeenCalled();
  });
});

describe('ReinitialiserMotDePassePage', () => {
  it('lit le jeton dans le fragment de l’URL puis le retire de l’adresse', () => {
    const { fixture } = monter(ResetPasswordPage, {}, { fragment: 'jeton=abc123' });

    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith([], {
      fragment: undefined,
      replaceUrl: true,
    });
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).not.toBeNull();
  });

  it('propose de redemander un lien quand le jeton manque', () => {
    const { racine } = monter(ResetPasswordPage, {}, { fragment: null });

    expect(racine.querySelector('form')).toBeNull();
    expect(racine.textContent).toContain('incomplet ou invalide');
  });

  it('refuse deux mots de passe différents', () => {
    const reset = vi.fn();
    const { saisir, send } = monter(ResetPasswordPage, { reset }, { fragment: 'jeton=abc123' });

    saisir('newPassword', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-2');
    send();

    expect(reset).not.toHaveBeenCalled();
  });

  it('refuse un mot de passe trop court', () => {
    const reset = vi.fn();
    const { saisir, send } = monter(ResetPasswordPage, { reset }, { fragment: 'jeton=abc123' });

    saisir('newPassword', 'court');
    saisir('confirmation', 'court');
    send();

    expect(reset).not.toHaveBeenCalled();
  });

  it('envoie le jeton et le nouveau mot de passe puis confirme', () => {
    const reset = vi.fn().mockReturnValue(of(undefined));
    const { saisir, send, racine } = monter(
      ResetPasswordPage,
      { reset },
      { fragment: 'jeton=abc123' },
    );

    saisir('newPassword', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    send();

    expect(reset).toHaveBeenCalledWith('abc123', 'Un-Mot-De-Passe-Solide-1');
    expect(racine.textContent).toContain('Votre mot de passe a été modifié');
  });

  it('affiche l’erreur quand le lien est expiré', () => {
    const reset = vi
      .fn()
      .mockReturnValue(
        throwError(
          () =>
            new ApiError(
              'INVALID_RESET_TOKEN',
              'Ce lien de réinitialisation est invalide ou expiré',
            ),
        ),
      );
    const { saisir, send, racine } = monter(
      ResetPasswordPage,
      { reset },
      { fragment: 'jeton=abc123' },
    );

    saisir('newPassword', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    send();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain('invalide ou expiré');
  });
});

describe('ChangerMotDePassePage', () => {
  const auth = (mustChange: boolean, change = vi.fn().mockReturnValue(of(user))) => ({
    user: signal({ mustChangePassword: mustChange }),
    changeMyPassword: change,
    logout: () => of(undefined),
  });

  it('explique que le mot de passe est temporaire à la première connexion', () => {
    const { racine } = monter(ChangePasswordPage, auth(true));

    expect(racine.textContent).toContain('Choisissez votre mot de passe');
    expect(racine.textContent).toContain('Se déconnecter');
  });

  it('sert aussi de page « changer mon mot de passe »', () => {
    const { racine } = monter(ChangePasswordPage, auth(false));

    expect(racine.textContent).toContain('Changer mon mot de passe');
    expect(racine.textContent).toContain('Mot de passe actuel');
  });

  it('ne demande pas le mot de passe temporaire au premier changement', () => {
    const change = vi.fn().mockReturnValue(of(user));
    const { saisir, send, racine, navigation } = monter(ChangePasswordPage, auth(true, change));

    expect(racine.querySelector('#oldPassword')).toBeNull();
    saisir('newPassword', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    send();

    expect(change).toHaveBeenCalledWith(null, 'Un-Mot-De-Passe-Solide-1');
    expect(navigation).toHaveBeenCalledWith('/dashboard');
  });

  it('exige l’ancien mot de passe quand le changement est volontaire', () => {
    const change = vi.fn().mockReturnValue(of(user));
    const { saisir, send } = monter(ChangePasswordPage, auth(false, change));

    saisir('newPassword', 'Un-Mot-De-Passe-Solide-1');
    saisir('confirmation', 'Un-Mot-De-Passe-Solide-1');
    send();
    expect(change).not.toHaveBeenCalled();

    saisir('oldPassword', 'Actuel-Solide-2026');
    send();
    expect(change).toHaveBeenCalledWith('Actuel-Solide-2026', 'Un-Mot-De-Passe-Solide-1');
  });

  it('affiche la raison du refus d’un mot de passe faible', () => {
    const change = vi
      .fn()
      .mockReturnValue(
        throwError(
          () => new ApiError('WEAK_PASSWORD', 'faible', { detail: 'Mot de passe trop courant' }),
        ),
      );
    const { saisir, send, racine } = monter(ChangePasswordPage, auth(false, change));

    saisir('oldPassword', 'Actuel-Solide-2026');
    saisir('newPassword', 'MotDePasse1234');
    saisir('confirmation', 'MotDePasse1234');
    send();

    expect(racine.querySelector('[role="alert"]')?.textContent).toContain(
      'Mot de passe trop courant',
    );
  });
});
