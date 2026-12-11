import { homeRoute } from './accueil';

describe('homeRoute', () => {
  it('envoie le professeur vers le scan', () => {
    expect(homeRoute({ role: 'TEACHER', mustChangePassword: false })).toBe('/prof/scanner');
  });

  it('envoie les autres rôles vers le tableau de bord', () => {
    expect(homeRoute({ role: 'ADMIN', mustChangePassword: false })).toBe('/dashboard');
    expect(homeRoute({ role: 'MANAGER', mustChangePassword: false })).toBe('/dashboard');
  });

  it('impose le changement du mot de passe temporaire, quel que soit le rôle', () => {
    expect(homeRoute({ role: 'TEACHER', mustChangePassword: true })).toBe('/changer-mot-de-passe');
  });
});
