import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { ServicePermissions } from '../../core/auth/service-permissions';
import { ActionsUtilisateur } from './actions-utilisateur';
import { Utilisateur } from './utilisateurs.model';
import { UtilisateursService } from './utilisateurs.service';

const awa: Utilisateur = {
  id: 'u1',
  email: 'awa@ecole.sn',
  prenom: 'Awa',
  nom: 'Ndiaye',
  role: 'PROFESSEUR',
  actif: true,
  doitChangerMotDePasse: false,
  creeLe: '2026-12-10T08:00:00.000Z',
};

@Component({
  standalone: true,
  imports: [ActionsUtilisateur],
  template: `<app-actions-utilisateur
    [utilisateur]="utilisateur"
    (modifie)="modifies = modifies + 1"
    (supprime)="supprimes = supprimes + 1"
  />`,
})
class Hote {
  utilisateur = awa;
  modifies = 0;
  supprimes = 0;
}

describe('ActionsUtilisateur', () => {
  let droitsAccordes = true;
  beforeEach(() => (droitsAccordes = true));

  const service = {
    changerActivation: vi.fn(),
    reinitialiserMotDePasse: vi.fn(),
    supprimer: vi.fn(),
    modifier: vi.fn(),
  };

  const monter = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: UtilisateursService, useValue: service },
        { provide: ServicePermissions, useValue: { peut: () => droitsAccordes } },
      ],
    });
    const fixture = TestBed.createComponent(Hote);
    fixture.detectChanges();
    const racine = fixture.nativeElement as HTMLElement;
    const bouton = (libelle: string) =>
      racine.querySelector<HTMLElement>(`button[aria-label^="${libelle}"]`);
    const cliquerDialogue = (texte: string) => {
      Array.from(racine.querySelectorAll('app-modale button'))
        .find((b) => b.textContent?.includes(texte))
        ?.dispatchEvent(new MouseEvent('click'));
      fixture.detectChanges();
    };
    return { fixture, racine, bouton, cliquerDialogue };
  };

  beforeEach(() => vi.resetAllMocks());

  it('demande confirmation avant de désactiver puis prévient le parent', () => {
    service.changerActivation.mockReturnValue(of({ ...awa, actif: false }));
    const { fixture, racine, bouton, cliquerDialogue } = monter();

    bouton('Désactiver')?.click();
    fixture.detectChanges();
    expect(racine.textContent).toContain('ne pourra plus se connecter');
    expect(service.changerActivation).not.toHaveBeenCalled();

    cliquerDialogue('Désactiver');

    expect(service.changerActivation).toHaveBeenCalledWith('u1', false);
    expect(fixture.componentInstance.modifies).toBe(1);
  });

  it('prévient le parent après une suppression', () => {
    service.supprimer.mockReturnValue(of(awa));
    const { fixture, bouton, cliquerDialogue } = monter();

    bouton('Supprimer')?.click();
    fixture.detectChanges();
    cliquerDialogue('Supprimer');

    expect(service.supprimer).toHaveBeenCalledWith('u1');
    expect(fixture.componentInstance.supprimes).toBe(1);
    expect(fixture.componentInstance.modifies).toBe(0);
  });

  it("confirme l'envoi du courriel après une réinitialisation", () => {
    service.reinitialiserMotDePasse.mockReturnValue(of({ utilisateur: awa, courrielEnvoye: true }));
    const { fixture, racine, bouton, cliquerDialogue } = monter();

    bouton('Réinitialiser')?.click();
    fixture.detectChanges();
    cliquerDialogue('Générer un mot de passe');

    expect(racine.textContent).toContain('a été envoyé à');
  });

  it("affiche l'erreur du serveur sans fermer la fenêtre", () => {
    service.supprimer.mockReturnValue(
      throwError(() => new ErreurApi('DERNIER_ADMIN', 'Dernier administrateur')),
    );
    const { fixture, racine, bouton, cliquerDialogue } = monter();

    bouton('Supprimer')?.click();
    fixture.detectChanges();
    cliquerDialogue('Supprimer');

    expect(racine.textContent).toContain('Dernier administrateur');
    expect(fixture.componentInstance.supprimes).toBe(0);
  });

  it('masque les actions que le rôle connecté ne peut pas faire', () => {
    droitsAccordes = false;
    const { racine } = monter();

    expect(racine.querySelectorAll('button').length).toBe(0);
  });
});
