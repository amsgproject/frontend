import { readableDuration } from './parametrage.model';

describe('readableDuration', () => {
  it('convertit les minutes en jours ou en heures quand le compte tombe juste', () => {
    expect(readableDuration(10080, 'MINUTES')).toBe('7 jours');
    expect(readableDuration(1440, 'MINUTES')).toBe('1 jour');
    expect(readableDuration(120, 'MINUTES')).toBe('2 heures');
    expect(readableDuration(60, 'MINUTES')).toBe('1 heure');
  });

  it('convertit les secondes en minutes quand le compte tombe juste', () => {
    expect(readableDuration(120, 'SECONDS')).toBe('2 min');
    expect(readableDuration(3600, 'SECONDS')).toBe('1 heure');
  });

  it('ne convertit pas un montant en durée', () => {
    expect(readableDuration(10000, 'CURRENCY_PER_HOUR')).toBe('');
    expect(readableDuration(7, 'DAYS')).toBe('');
  });

  it('ne dit rien quand la valeur est déjà lisible ou ne tombe pas juste', () => {
    expect(readableDuration(30, 'SECONDS')).toBe('');
    expect(readableDuration(30, 'MINUTES')).toBe('');
    expect(readableDuration(90, 'MINUTES')).toBe('');
    expect(readableDuration(100, 'SECONDS')).toBe('');
  });
});
