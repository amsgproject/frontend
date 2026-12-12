import { readApiUrl } from './config-execution';

describe('lireUrlApi', () => {
  afterEach(() => delete window.__CONFIG__);

  it("renvoie l'adresse du fichier de configuration", () => {
    window.__CONFIG__ = { apiUrl: 'https://api.exemple.com/graphql' };

    expect(readApiUrl()).toBe('https://api.exemple.com/graphql');
  });

  it('retombe sur localhost sans configuration', () => {
    expect(readApiUrl()).toBe('http://localhost:3000/graphql');
  });

  it('ignore une adresse vide', () => {
    window.__CONFIG__ = { apiUrl: '  ' };

    expect(readApiUrl()).toBe('http://localhost:3000/graphql');
  });
});
