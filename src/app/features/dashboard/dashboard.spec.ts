import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ServicePermissions } from '../../core/auth/service-permissions';
import { Dashboard } from './dashboard';
import { DashboardService } from './dashboard.service';

describe('Dashboard', () => {
  const service = {
    teachers: vi.fn(),
    managers: vi.fn(),
    terminals: vi.fn(),
    programs: vi.fn(),
    classes: vi.fn(),
    courses: vi.fn(),
  };

  const show = (allowed: string[]) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: service },
        {
          provide: ServicePermissions,
          useValue: { can: (_a: string, s: string) => allowed.includes(s) },
        },
      ],
    });
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    return fixture;
  };

  const text = (fixture: ReturnType<typeof show>) =>
    (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(() => Object.values(service).forEach((fn) => fn.mockReset()));

  it('affiche les chiffres des professeurs et des bornes pour un administrateur', () => {
    service.teachers.mockReturnValue(of({ total: 12, active: 9, inactive: 3 }));
    service.managers.mockReturnValue(of(2));
    service.programs.mockReturnValue(of(4));
    service.classes.mockReturnValue(of(6));
    service.courses.mockReturnValue(of(3));
    service.terminals.mockReturnValue(
      of({
        total: 2,
        online: 1,
        offline: 1,
        pending: 0,
        revoked: 0,
        terminals: [
          {
            id: '1',
            name: 'Hall',
            location: 'RDC',
            status: 'ACTIVE',
            online: true,
            lastActivityAt: null,
          },
          {
            id: '2',
            name: 'Cour',
            location: null,
            status: 'ACTIVE',
            online: false,
            lastActivityAt: null,
          },
        ],
      }),
    );

    const content = text(
      show(['Professeur', 'Utilisateur', 'Borne', 'Programme', 'Classe', 'Cours']),
    );

    expect(content).toContain('12');
    expect(content).toContain('9 actifs');
    expect(content).toContain('3 désactivés');
    expect(content).toContain('Hall');
    expect(content).toContain('Emplacement non précisé');
    expect(content).toContain('en ligne');
  });

  it("n'interroge que ce que le rôle a le droit de voir", () => {
    service.teachers.mockReturnValue(of({ total: 1, active: 1, inactive: 0 }));

    const content = text(show(['Professeur']));

    expect(service.teachers).toHaveBeenCalled();
    expect(service.managers).not.toHaveBeenCalled();
    expect(service.terminals).not.toHaveBeenCalled();
    expect(content).toContain('Professeurs');
    expect(content).not.toContain('Bornes');
  });

  it('isole une erreur à sa carte', () => {
    service.teachers.mockReturnValue(throwError(() => new Error('boom')));
    service.managers.mockReturnValue(of(2));

    const content = text(show(['Professeur', 'Utilisateur']));

    expect(content).toContain('Chargement impossible');
    expect(content).toContain('comptes de gestion');
  });

  it("indique qu'il n'y a rien à afficher sans aucun droit", () => {
    expect(text(show([]))).toContain('Aucune information à afficher');
  });

  it('invite à créer une borne quand il n’y en a aucune', () => {
    service.terminals.mockReturnValue(
      of({ total: 0, online: 0, offline: 0, pending: 0, revoked: 0, terminals: [] }),
    );

    expect(text(show(['Borne']))).toContain('Aucune borne pour l');
  });
});
