import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { TerminalDeviceService } from './appareil-borne.service';

describe('AppareilBorneService', () => {
  let run: ReturnType<typeof vi.fn>;
  let service: TerminalDeviceService;

  beforeEach(() => {
    run = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ClientGraphql, useValue: { run } }],
    });
    service = TestBed.inject(TerminalDeviceService);
  });

  it('appaire avec le code, en opération publique, sans jamais demander de jeton', () => {
    const session = {
      sessionExpiresAt: '2026-12-12T08:00:00Z',
      terminal: { name: 'Accueil', location: null },
    };
    run.mockReturnValue(of({ pairTerminal: session }));
    let result: unknown;

    service.pair('Abcd2345').subscribe((r) => (result = r));

    expect(result).toEqual(session);
    const [requete, variables, options] = run.mock.calls[0] as [string, object, object];
    expect(variables).toEqual({ input: { code: 'Abcd2345' } });
    expect(options).toEqual({ publique: true });
    expect(requete).not.toContain('jetonAppareil');
  });

  it("lit le QR courant en opération publique (l'identité est le cookie)", () => {
    const qr = {
      content: 'TT1.b1.5.sig',
      expiresInMs: 9000,
      rotationSeconds: 30,
      terminalName: 'Accueil',
      terminalLocation: 'Hall',
    };
    run.mockReturnValue(of({ qrTerminal: qr }));
    let result: unknown;

    service.readQr().subscribe((r) => (result = r));

    expect(result).toEqual(qr);
    expect((run.mock.calls[0] as unknown[])[2]).toEqual({ publique: true });
  });
});
