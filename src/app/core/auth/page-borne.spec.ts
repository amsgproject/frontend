import { isTerminalDevicePath } from './page-borne';

describe('isTerminalDevicePath', () => {
  it("reconnaît la page de l'appareil de pointage", () => {
    expect(isTerminalDevicePath('/borne')).toBe(true);
    expect(isTerminalDevicePath('/borne/')).toBe(true);
  });

  it("ne confond pas avec la page d'administration des bornes", () => {
    expect(isTerminalDevicePath('/bornes')).toBe(false);
  });

  it('refuse les autres pages et une adresse absente', () => {
    expect(isTerminalDevicePath('/dashboard')).toBe(false);
    expect(isTerminalDevicePath('/')).toBe(false);
    expect(isTerminalDevicePath(undefined)).toBe(false);
  });
});
