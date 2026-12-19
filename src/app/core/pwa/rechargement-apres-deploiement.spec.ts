import { NavigationError } from '@angular/router';
import { isChunkLoadError, rechargerSiNouvelleVersion } from './rechargement-apres-deploiement';

describe('rechargement après déploiement', () => {
  const assign = vi.fn();
  const locationOriginale = globalThis.location;

  beforeEach(() => {
    sessionStorage.clear();
    assign.mockReset();
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      value: { ...locationOriginale, assign },
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      value: locationOriginale,
    });
  });

  const erreurChunk = new TypeError(
    'Failed to fetch dynamically imported module: https://exemple.sn/chunk-AB12.js',
  );

  it('reconnaît une erreur de chargement de chunk', () => {
    expect(isChunkLoadError(erreurChunk)).toBe(true);
    expect(isChunkLoadError(new Error('Accès refusé'))).toBe(false);
  });

  it('recharge vers la page visée quand un chunk est introuvable', () => {
    rechargerSiNouvelleVersion(new NavigationError(1, '/seances', erreurChunk));
    expect(assign).toHaveBeenCalledWith('/seances');
  });

  it('ne recharge pas en boucle', () => {
    rechargerSiNouvelleVersion(new NavigationError(1, '/seances', erreurChunk));
    rechargerSiNouvelleVersion(new NavigationError(2, '/seances', erreurChunk));
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('ignore les autres erreurs de navigation', () => {
    rechargerSiNouvelleVersion(new NavigationError(1, '/seances', new Error('Garde')));
    expect(assign).not.toHaveBeenCalled();
  });
});
