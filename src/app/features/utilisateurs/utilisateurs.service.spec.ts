import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { UserFilter, User } from './utilisateurs.model';
import { UsersService } from './utilisateurs.service';

const user: User = {
  id: 'u1',
  email: 'awa@ecole.sn',
  firstName: 'Awa',
  lastName: 'Ndiaye',
  role: 'TEACHER',
  active: true,
  mustChangePassword: true,
  createdAt: '2026-12-10T08:00:00.000Z',
};

const emptyFilter: UserFilter = {
  search: '',
  role: '',
  active: '',
  page: 1,
  pageSize: 20,
};

describe('UtilisateursService', () => {
  let service: UsersService;
  let run: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    run = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ClientGraphql, useValue: { run } }],
    });
    service = TestBed.inject(UsersService);
  });

  it("n'envoie que les filtres renseignés", () => {
    run.mockReturnValue(of({ users: { elements: [], total: 0 } }));

    service.list(emptyFilter).subscribe();

    expect(run.mock.calls[0][1]).toEqual({ filter: { page: 1, pageSize: 20 } });
  });

  it('convertit les filtres de la liste en variables GraphQL', () => {
    run.mockReturnValue(of({ users: { elements: [], total: 0 } }));

    service
      .list({ ...emptyFilter, search: '  awa ', role: 'TEACHER', active: 'false', page: 2 })
      .subscribe();

    expect(run.mock.calls[0][1]).toEqual({
      filter: { page: 2, pageSize: 20, search: 'awa', role: 'TEACHER', active: false },
    });
  });

  it('renvoie la page reçue', () => {
    run.mockReturnValue(of({ users: { elements: [user], total: 1 } }));
    let page: unknown;

    service.list(emptyFilter).subscribe((p) => (page = p));

    expect(page).toEqual({ elements: [user], total: 1 });
  });

  it('indique si le courriel a été envoyé à la création', () => {
    run.mockReturnValue(of({ createUser: { user, emailSent: true } }));
    let sent: boolean | undefined;

    service
      .create({ email: 'awa@ecole.sn', firstName: 'Awa', lastName: 'Ndiaye', role: 'TEACHER' })
      .subscribe((r) => (sent = r.emailSent));

    expect(sent).toBe(true);
  });

  it("n'envoie la fiche professeur que si elle est renseignée", () => {
    run.mockReturnValue(of({ updateUser: user }));
    const base = {
      email: 'awa@ecole.sn',
      firstName: 'Awa',
      lastName: 'Ndiaye',
      role: 'TEACHER',
    } as const;

    service.update('u1', base).subscribe();
    service.update('u1', { ...base, teacher: { phone: '770001122' } }).subscribe();

    expect(run.mock.calls[0][1]).toEqual({ id: 'u1', input: base });
    expect(run.mock.calls[1][1]).toEqual({
      id: 'u1',
      input: { ...base, teacher: { phone: '770001122' } },
    });
  });

  it("envoie l'état d'activation voulu", () => {
    run.mockReturnValue(of({ changeUserActivation: { ...user, active: false } }));

    service.changeActivation('u1', false).subscribe();

    expect(run.mock.calls[0][1]).toEqual({ id: 'u1', active: false });
  });
});
