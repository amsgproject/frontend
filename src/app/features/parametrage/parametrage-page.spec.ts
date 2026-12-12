import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ApiError } from '../../core/api/client-graphql';
import { SettingsPage } from './parametrage-page';
import { Setting } from './parametrage.model';
import { SettingsService } from './parametrage.service';

const setting = (override: Partial<Setting> = {}): Setting => ({
  key: 'terminal.qrRotationSeconds',
  group: 'Bornes',
  label: 'Changement du QR code',
  description: 'Durée de validité du QR',
  unit: 'SECONDS',
  value: 30,
  defaultValue: 30,
  min: 10,
  max: 3600,
  customized: false,
  ...override,
});

describe('SettingsPage', () => {
  const create = (list: () => Observable<Setting[]>, extra: object = {}) => {
    TestBed.configureTestingModule({
      providers: [{ provide: SettingsService, useValue: { list, ...extra } }],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    return fixture;
  };

  const root = (fixture: ReturnType<typeof create>) => fixture.nativeElement as HTMLElement;
  const text = (fixture: ReturnType<typeof create>) => root(fixture).textContent ?? '';
  const button = (fixture: ReturnType<typeof create>, label: string) =>
    Array.from(root(fixture).querySelectorAll('button')).find((b) =>
      b.textContent?.includes(label),
    ) as HTMLButtonElement;
  const type = (fixture: ReturnType<typeof create>, value: string) => {
    const input = root(fixture).querySelector('input') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  it('affiche les paramètres par groupe avec leur valeur et leurs limites', () => {
    const fixture = create(() =>
      of([
        setting(),
        setting({
          key: 'clocking.windowBeforeMinutes',
          group: 'Pointage',
          label: 'Avant',
          unit: 'MINUTES',
          min: 0,
          max: 240,
        }),
      ]),
    );

    expect(text(fixture)).toContain('Bornes');
    expect(text(fixture)).toContain('Pointage');
    expect(text(fixture)).toContain('Changement du QR code');
    expect(text(fixture)).toContain('Par défaut : 30 secondes');
    expect(text(fixture)).toContain('de 10 à 3600 secondes');
    expect((root(fixture).querySelector('input') as HTMLInputElement).value).toBe('30');
  });

  it("affiche l'erreur de l'API", () => {
    const fixture = create(() => throwError(() => new ApiError('RESEAU', 'Serveur injoignable')));

    expect(text(fixture)).toContain('Serveur injoignable');
  });

  it("n'active « Enregistrer » que pour une valeur modifiée et valide", () => {
    const fixture = create(() => of([setting()]));
    expect(button(fixture, 'Enregistrer').disabled).toBe(true);

    type(fixture, '60');
    expect(button(fixture, 'Enregistrer').disabled).toBe(false);

    type(fixture, '5');
    expect(button(fixture, 'Enregistrer').disabled).toBe(true);
    expect(text(fixture)).toContain('Entier entre 10 et 3600');

    type(fixture, '12.5');
    expect(button(fixture, 'Enregistrer').disabled).toBe(true);

    type(fixture, '');
    expect(button(fixture, 'Enregistrer').disabled).toBe(true);
  });

  it('enregistre la valeur saisie puis affiche la valeur appliquée', () => {
    const update = vi.fn().mockReturnValue(of(setting({ value: 60, customized: true })));
    const fixture = create(() => of([setting()]), { update });

    type(fixture, '60');
    button(fixture, 'Enregistrer').click();
    fixture.detectChanges();

    expect(update).toHaveBeenCalledWith('terminal.qrRotationSeconds', 60);
    expect(text(fixture)).toContain('Enregistré');
    expect((root(fixture).querySelector('input') as HTMLInputElement).value).toBe('60');
    expect(button(fixture, 'Rétablir la valeur par défaut')).toBeDefined();
  });

  it('propose « Rétablir la valeur par défaut » seulement pour un paramètre modifié, et le remet', () => {
    const reset = vi.fn().mockReturnValue(of(setting()));
    const fixture = create(() => of([setting({ value: 60, customized: true })]), { reset });

    button(fixture, 'Rétablir la valeur par défaut').click();
    fixture.detectChanges();

    expect(reset).toHaveBeenCalledWith('terminal.qrRotationSeconds');
    expect(button(fixture, 'Rétablir la valeur par défaut')).toBeUndefined();
    expect((root(fixture).querySelector('input') as HTMLInputElement).value).toBe('30');
  });

  it("montre l'erreur du serveur sur la ligne concernée", () => {
    const update = vi
      .fn()
      .mockReturnValue(throwError(() => new ApiError('SETTING_VALUE_INVALID', 'Valeur refusée')));
    const fixture = create(() => of([setting()]), { update });

    type(fixture, '60');
    button(fixture, 'Enregistrer').click();
    fixture.detectChanges();

    expect(text(fixture)).toContain('Valeur refusée');
    expect(text(fixture)).not.toContain('Enregistré');
  });

  it("affiche le prix de l'heure en FCFA, sans l'aide de durée", () => {
    const fixture = create(() =>
      of([
        setting({
          key: 'billing.hourlyRate',
          group: 'Facturation',
          label: "Prix de l'heure",
          unit: 'CURRENCY_PER_HOUR',
          value: 10000,
          defaultValue: 10000,
          min: 1,
          max: 10000000,
        }),
      ]),
    );

    expect(text(fixture)).toContain('Facturation');
    expect(text(fixture)).toContain('Par défaut : 10000 FCFA par heure');
    expect(text(fixture)).not.toContain('soit');
  });

  it("affiche la déconnexion d'une borne en jours", () => {
    const fixture = create(() =>
      of([
        setting({
          key: 'terminal.inactivityDays',
          label: "Déconnexion d'une borne inactive",
          unit: 'DAYS',
          value: 7,
          defaultValue: 7,
          min: 1,
          max: 365,
        }),
      ]),
    );

    expect(text(fixture)).toContain('Par défaut : 7 jours');
    expect(text(fixture)).toContain('de 1 à 365 jours');
    expect(text(fixture)).not.toContain('soit');
  });

  it('aide à lire une grande valeur en jours', () => {
    const fixture = create(() =>
      of([
        setting({
          key: 'k',
          unit: 'MINUTES',
          value: 10080,
          defaultValue: 10080,
          min: 5,
          max: 525600,
        }),
      ]),
    );

    expect(text(fixture)).toContain('soit 7 jours');
    expect(text(fixture)).toContain('(7 jours)');
  });
});
