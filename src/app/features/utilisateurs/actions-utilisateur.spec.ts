import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { ServicePermissions } from '../../core/auth/service-permissions';
import { UserActions } from './actions-utilisateur';
import { User } from './utilisateurs.model';
import { UsersService } from './utilisateurs.service';

const awa: User = {
  id: 'u1',
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Ndiaye',
  role: 'TEACHER',
  active: true,
  mustChangePassword: false,
  createdAt: '2026-12-10T08:00:00.000Z',
};

@Component({
  standalone: true,
  imports: [UserActions],
  template: `<app-actions-utilisateur
    [user]="user"
    (updated)="modifies = modifies + 1"
    (deleted)="deleted = deleted + 1"
  />`,
})
class Hote {
  user = awa;
  modifies = 0;
  deleted = 0;
}

describe('ActionsUtilisateur', () => {
  let grantedRights = true;
  beforeEach(() => (grantedRights = true));

  const service = {
    changeActivation: vi.fn(),
    resetPassword: vi.fn(),
    delete: vi.fn(),
    update: vi.fn(),
  };

  const monter = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: UsersService, useValue: service },
        { provide: ServicePermissions, useValue: { can: () => grantedRights } },
      ],
    });
    const fixture = TestBed.createComponent(Hote);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    const bouton = (label: string) =>
      racine.querySelector<HTMLElement>(`button[aria-label^="${label}"]`);
    const cliquerDialogue = (text: string) => {
      Array.from(racine.querySelectorAll('app-modale button'))
        .find((b) => b.textContent?.includes(text))
        ?.dispatchEvent(new MouseEvent('click'));
      fixture.detectChanges();
    };
    return { fixture, racine, bouton, cliquerDialogue };
  };

  beforeEach(() => vi.resetAllMocks());

  it('demande confirmation avant de désactiver puis prévient le parent', () => {
    service.changeActivation.mockReturnValue(of({ ...awa, active: false }));
    const { fixture, racine, bouton, cliquerDialogue } = monter();

    bouton('Désactiver')?.click();
    fixture.detectChanges();
    expect(racine.textContent).toContain('ne pourra plus se connecter');
    expect(service.changeActivation).not.toHaveBeenCalled();

    cliquerDialogue('Désactiver');

    expect(service.changeActivation).toHaveBeenCalledWith('u1', false);
    expect(fixture.componentInstance.modifies).toBe(1);
  });

  it('prévient le parent après une suppression', () => {
    service.delete.mockReturnValue(of(awa));
    const { fixture, bouton, cliquerDialogue } = monter();

    bouton('Supprimer')?.click();
    fixture.detectChanges();
    cliquerDialogue('Supprimer');

    expect(service.delete).toHaveBeenCalledWith('u1');
    expect(fixture.componentInstance.deleted).toBe(1);
    expect(fixture.componentInstance.modifies).toBe(0);
  });

  it("confirme l'envoi du courriel après une réinitialisation", () => {
    service.resetPassword.mockReturnValue(of({ user: awa, emailSent: true }));
    const { fixture, racine, bouton, cliquerDialogue } = monter();

    bouton('Réinitialiser')?.click();
    fixture.detectChanges();
    cliquerDialogue('Générer un mot de passe');

    expect(racine.textContent).toContain('a été envoyé à');
  });

  it("affiche l'erreur du serveur sans fermer la fenêtre", () => {
    service.delete.mockReturnValue(
      throwError(() => new ApiError('LAST_ADMIN', 'Dernier administrateur')),
    );
    const { fixture, racine, bouton, cliquerDialogue } = monter();

    bouton('Supprimer')?.click();
    fixture.detectChanges();
    cliquerDialogue('Supprimer');

    expect(racine.textContent).toContain('Dernier administrateur');
    expect(fixture.componentInstance.deleted).toBe(0);
  });

  it('masque les actions que le rôle connecté ne peut pas faire', () => {
    grantedRights = false;
    const { racine } = monter();

    expect(racine.querySelectorAll('button').length).toBe(0);
  });
});
