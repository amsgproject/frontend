import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { AppareilBorneService } from './appareil-borne.service';

describe('AppareilBorneService', () => {
  let executer: ReturnType<typeof vi.fn>;
  let service: AppareilBorneService;

  beforeEach(() => {
    executer = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ClientGraphql, useValue: { executer } }],
    });
    service = TestBed.inject(AppareilBorneService);
  });

  it('appaire avec le code, en opération publique, sans jamais demander de jeton', () => {
    const session = {
      sessionExpireLe: '2026-12-12T08:00:00Z',
      borne: { nom: 'Accueil', emplacement: null },
    };
    executer.mockReturnValue(of({ appairerBorne: session }));
    let resultat: unknown;

    service.appairer('Abcd2345').subscribe((r) => (resultat = r));

    expect(resultat).toEqual(session);
    const [requete, variables, options] = executer.mock.calls[0] as [string, object, object];
    expect(variables).toEqual({ entree: { code: 'Abcd2345' } });
    expect(options).toEqual({ publique: true });
    expect(requete).not.toContain('jetonAppareil');
  });

  it("lit le QR courant en opération publique (l'identité est le cookie)", () => {
    const qr = {
      contenu: 'TT1.b1.5.sig',
      expireDansMs: 9000,
      rotationSecondes: 30,
      nomBorne: 'Accueil',
      emplacementBorne: 'Hall',
    };
    executer.mockReturnValue(of({ qrBorne: qr }));
    let resultat: unknown;

    service.lireQr().subscribe((r) => (resultat = r));

    expect(resultat).toEqual(qr);
    expect((executer.mock.calls[0] as unknown[])[2]).toEqual({ publique: true });
  });
});
