import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { Setting } from './parametrage.model';
import { SettingsService } from './parametrage.service';

const setting: Setting = {
  key: 'terminal.qrRotationSeconds',
  group: 'Bornes',
  label: 'Changement du QR code',
  description: 'd',
  unit: 'SECONDS',
  value: 60,
  defaultValue: 30,
  min: 10,
  max: 3600,
  customized: true,
};

describe('SettingsService', () => {
  let run: ReturnType<typeof vi.fn>;
  let service: SettingsService;

  beforeEach(() => {
    run = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: ClientGraphql, useValue: { run } }] });
    service = TestBed.inject(SettingsService);
  });

  it('liste les paramètres', () => {
    run.mockReturnValue(of({ settings: [setting] }));
    let result: Setting[] = [];

    service.list().subscribe((r) => (result = r));

    expect(result).toEqual([setting]);
    expect(run.mock.calls[0][0]).toContain('settings');
  });

  it('modifie un paramètre avec sa clé et sa valeur', () => {
    run.mockReturnValue(of({ updateSetting: setting }));
    let result: Setting | undefined;

    service.update(setting.key, 60).subscribe((r) => (result = r));

    expect(result).toEqual(setting);
    expect(run.mock.calls[0][1]).toEqual({ input: { key: setting.key, value: 60 } });
  });

  it('remet un paramètre à sa valeur par défaut', () => {
    run.mockReturnValue(of({ resetSetting: { ...setting, value: 30, customized: false } }));
    let result: Setting | undefined;

    service.reset(setting.key).subscribe((r) => (result = r));

    expect(result?.customized).toBe(false);
    expect(run.mock.calls[0][1]).toEqual({ key: setting.key });
  });
});
