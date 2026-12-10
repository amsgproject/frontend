import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { ErreurApi } from '../../core/api/client-graphql';
import { PageUtilisateurs, Utilisateur } from './utilisateurs.model';
import { UtilisateursPage } from './utilisateurs-page';
import { UtilisateursService } from './utilisateurs.service';

const awa: Utilisateur = {
  id: 'u1',
  email: 'awa@ecole.sn',
  prenom: 'Awa',
  nom: 'Ndiaye',
  role: 'PROFESSEUR',
  actif: true,
  doitChangerMotDePasse: true,
  creeLe: '2026-12-10T08:00:00.000Z',
};

describe('UtilisateursPage', () => {
  const creerPage = (lister: () => Observable<PageUtilisateurs>, extra: object = {}) => {
    TestBed.configureTestingModule({
      providers: [
        { provide: UtilisateursService, useValue: { lister, ...extra } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { role: 'PROFESSEUR' } } } },
      ],
    });
    const fixture = TestBed.createComponent(UtilisateursPage);
    fixture.detectChanges();
    return fixture;
  };

  const texte = (fixture: ReturnType<typeof creerPage>) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('affiche les utilisateurs reçus', () => {
    const fixture = creerPage(() => of({ elements: [awa], total: 1 }));

    expect(texte(fixture)).toContain('Awa Ndiaye');
    expect(texte(fixture)).toContain('awa@ecole.sn');
    expect(texte(fixture)).toContain('Professeurs');
    expect(texte(fixture)).toContain('Mot de passe temporaire');
  });

  it("affiche l'état vide quand il n'y a aucun compte", () => {
    const fixture = creerPage(() => of({ elements: [], total: 0 }));

    expect(texte(fixture)).toContain('Aucun professeur pour le moment');
  });

  it("affiche l'erreur de l'API avec un bouton pour réessayer", () => {
    const lister = vi
      .fn()
      .mockReturnValueOnce(
        throwError(() => new ErreurApi('RESEAU', 'Impossible de joindre le serveur')),
      )
      .mockReturnValue(of({ elements: [awa], total: 1 }));
    const fixture = creerPage(lister);

    expect(texte(fixture)).toContain('Impossible de joindre le serveur');

    const bouton = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ).find((b) => b.textContent?.includes('Réessayer'));
    bouton?.click();
    fixture.detectChanges();

    expect(texte(fixture)).toContain('Awa Ndiaye');
  });

  it("confirme l'envoi du courriel après une création réussie", () => {
    const creer = vi.fn().mockReturnValue(of({ utilisateur: awa, courrielEnvoye: true }));
    const fixture = creerPage(() => of({ elements: [], total: 0 }), { creer });
    const page = fixture.componentInstance as unknown as {
      ouvrir: (d: unknown) => void;
      enregistrer: (s: unknown) => void;
    };

    page.ouvrir({ type: 'creation' });
    page.enregistrer({ email: 'awa@ecole.sn', prenom: 'Awa', nom: 'Ndiaye', role: 'PROFESSEUR' });
    fixture.detectChanges();

    expect(creer).toHaveBeenCalledOnce();
    expect(texte(fixture)).toContain('a été envoyé à');
    expect(texte(fixture)).not.toContain('Temporaire');
  });

  it("affiche l'erreur du serveur dans la fenêtre quand la création échoue", () => {
    const creer = vi
      .fn()
      .mockReturnValue(
        throwError(() => new ErreurApi('EMAIL_DEJA_UTILISE', 'E-mail déjà utilisé')),
      );
    const fixture = creerPage(() => of({ elements: [], total: 0 }), { creer });
    const page = fixture.componentInstance as unknown as {
      ouvrir: (d: unknown) => void;
      enregistrer: (s: unknown) => void;
    };

    page.ouvrir({ type: 'creation' });
    page.enregistrer({ email: 'awa@ecole.sn', prenom: 'Awa', nom: 'Ndiaye', role: 'PROFESSEUR' });
    fixture.detectChanges();

    expect(texte(fixture)).toContain('E-mail déjà utilisé');
    expect(texte(fixture)).not.toContain('Temporaire');
  });
});
