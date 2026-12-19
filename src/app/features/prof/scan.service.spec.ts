import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { ScanService } from './scan.service';

describe('ScanService', () => {
  it('envoie le QR à la mutation de pointage et rend son résultat', () => {
    const run = vi
      .fn()
      .mockReturnValue(
        of({ clockIn: { accepted: true, rejectionCode: null, message: 'Arrivée enregistrée.' } }),
      );
    TestBed.configureTestingModule({ providers: [{ provide: ClientGraphql, useValue: { run } }] });
    let result: unknown;

    TestBed.inject(ScanService)
      .clockIn('TT1.b1.5.sig')
      .subscribe((r) => (result = r));

    expect(result).toEqual({ accepted: true, rejectionCode: null, message: 'Arrivée enregistrée.' });
    expect(run.mock.calls[0][0]).toContain('clockIn(input: $input)');
    expect(run.mock.calls[0][1]).toEqual({ input: { content: 'TT1.b1.5.sig' } });
  });
});
