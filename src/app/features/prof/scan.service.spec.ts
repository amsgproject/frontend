import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { ScanService } from './scan.service';

describe('ScanService', () => {
  it('envoie le contenu lu et rend la borne reconnue par le serveur', () => {
    const run = vi
      .fn()
      .mockReturnValue(
        of({ checkTerminalQr: { terminalName: 'Entrée', terminalLocation: 'Hall' } }),
      );
    TestBed.configureTestingModule({ providers: [{ provide: ClientGraphql, useValue: { run } }] });
    let result: unknown;

    TestBed.inject(ScanService)
      .check('TT1.b1.5.sig')
      .subscribe((r) => (result = r));

    expect(result).toEqual({ terminalName: 'Entrée', terminalLocation: 'Hall' });
    expect(run.mock.calls[0][0]).toContain('checkTerminalQr');
    expect(run.mock.calls[0][1]).toEqual({ input: { content: 'TT1.b1.5.sig' } });
  });
});
