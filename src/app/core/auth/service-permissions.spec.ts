import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DirectivePeut } from './directive-peut';
import { ServiceAuthentification } from './service-authentification';
import { ServicePermissions } from './service-permissions';

describe('ServicePermissions', () => {
  const configurer = (permissions: string | null) => {
    const utilisateur = signal(permissions === null ? null : { permissions });
    TestBed.configureTestingModule({
      providers: [{ provide: ServiceAuthentification, useValue: { utilisateur } }],
    });
    return { service: TestBed.inject(ServicePermissions), utilisateur };
  };

  it('lit les règles envoyées par l’API', () => {
    const { service } = configurer(
      JSON.stringify([{ action: 'read', subject: ['Cours', 'Classe'] }]),
    );

    expect(service.peut('read', 'Cours')).toBe(true);
    expect(service.peut('create', 'Cours')).toBe(false);
    expect(service.peut('read', 'Borne')).toBe(false);
  });

  it('« manage all » autorise tout', () => {
    const { service } = configurer(JSON.stringify([{ action: 'manage', subject: 'all' }]));

    expect(service.peut('delete', 'Utilisateur')).toBe(true);
  });

  it.each([[null], ['pas du json'], ['{"a":1}']])(
    'n’autorise rien sans règles valides (%s)',
    (valeur) => {
      const { service } = configurer(valeur);

      expect(service.peut('read', 'Cours')).toBe(false);
    },
  );

  it('suit la connexion et la déconnexion', () => {
    const { service, utilisateur } = configurer(null);
    expect(service.peut('read', 'Cours')).toBe(false);

    utilisateur.set({ permissions: JSON.stringify([{ action: 'read', subject: 'Cours' }]) });

    expect(service.peut('read', 'Cours')).toBe(true);
  });
});

@Component({
  imports: [DirectivePeut],
  template: `<button *appPeut="['create', 'Utilisateur']">Ajouter</button>`,
})
class Hote {}

describe('DirectivePeut', () => {
  it('affiche l’élément seulement si le droit existe', async () => {
    const utilisateur = signal({ permissions: '[]' });
    TestBed.configureTestingModule({
      providers: [{ provide: ServiceAuthentification, useValue: { utilisateur } }],
    });
    const fixture = TestBed.createComponent(Hote);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('button')).toBeNull();

    utilisateur.set({ permissions: JSON.stringify([{ action: 'manage', subject: 'all' }]) });
    fixture.detectChanges();
    expect(element.querySelector('button')).not.toBeNull();

    utilisateur.set({ permissions: '[]' });
    fixture.detectChanges();
    expect(element.querySelector('button')).toBeNull();
  });
});
