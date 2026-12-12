import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { TerminalSummary } from './dashboard.model';
import { DashboardService } from './dashboard.service';

const terminal = (id: number, override: Partial<TerminalSummary> = {}): TerminalSummary => ({
  id: String(id),
  name: `Borne ${id}`,
  location: null,
  status: 'ACTIVE',
  online: false,
  lastActivityAt: null,
  ...override,
});

describe('DashboardService', () => {
  const run = vi.fn();
  const service = () => {
    TestBed.configureTestingModule({ providers: [{ provide: ClientGraphql, useValue: { run } }] });
    return TestBed.inject(DashboardService);
  };

  beforeEach(() => run.mockReset());

  it('calcule les professeurs actifs et désactivés à partir des deux totaux', () => {
    run.mockReturnValue(of({ all: { total: 12 }, active: { total: 9 } }));
    let result: unknown;

    service()
      .teachers()
      .subscribe((r) => (result = r));

    expect(result).toEqual({ total: 12, active: 9, inactive: 3 });
  });

  it('compte les gestionnaires, programmes, classes et cours', () => {
    const svc = service();
    const values: number[] = [];

    run.mockReturnValueOnce(of({ users: { total: 2 } }));
    svc.managers().subscribe((v) => values.push(v));
    run.mockReturnValueOnce(of({ programs: { total: 4 } }));
    svc.programs().subscribe((v) => values.push(v));
    run.mockReturnValueOnce(of({ schoolClasses: { total: 6 } }));
    svc.classes().subscribe((v) => values.push(v));
    run.mockReturnValueOnce(of({ courses: [{ id: '1' }, { id: '2' }, { id: '3' }] }));
    svc.courses().subscribe((v) => values.push(v));

    expect(values).toEqual([2, 4, 6, 3]);
  });

  it('range les bornes par état : en ligne, hors ligne, en attente, révoquées', () => {
    run.mockReturnValue(
      of({
        terminals: {
          total: 4,
          elements: [
            terminal(1, { online: true }),
            terminal(2),
            terminal(3, { status: 'PENDING' }),
            terminal(4, { status: 'REVOKED' }),
          ],
        },
      }),
    );
    let result:
      | { total: number; online: number; offline: number; pending: number; revoked: number }
      | undefined;

    service()
      .terminals()
      .subscribe((r) => (result = r));

    expect(result).toMatchObject({ total: 4, online: 1, offline: 1, pending: 1, revoked: 1 });
  });

  it('parcourt toutes les pages de bornes', () => {
    const first = Array.from({ length: 100 }, (_, i) => terminal(i));
    run
      .mockReturnValueOnce(of({ terminals: { total: 101, elements: first } }))
      .mockReturnValueOnce(of({ terminals: { total: 101, elements: [terminal(100)] } }));
    let total = 0;

    service()
      .terminals()
      .subscribe((r) => (total = r.total));

    expect(run).toHaveBeenCalledTimes(2);
    expect(run.mock.calls[1][1]).toEqual({ filter: { page: 2, pageSize: 100 } });
    expect(total).toBe(101);
  });
});
