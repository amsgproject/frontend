import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CanDirective } from './directive-peut';
import { AuthenticationService } from './service-authentification';
import { ServicePermissions } from './service-permissions';

describe('ServicePermissions', () => {
  const configurer = (permissions: string | null) => {
    const user = signal(permissions === null ? null : { permissions });
    TestBed.configureTestingModule({
      providers: [{ provide: AuthenticationService, useValue: { user } }],
    });
    return { service: TestBed.inject(ServicePermissions), user };
  };

  it('lit les règles envoyées par l’API', () => {
    const { service } = configurer(
      JSON.stringify([{ action: 'read', subject: ['Course', 'SchoolClass'] }]),
    );

    expect(service.can('read', 'Course')).toBe(true);
    expect(service.can('create', 'Course')).toBe(false);
    expect(service.can('read', 'Terminal')).toBe(false);
  });

  it('« manage all » autorise tout', () => {
    const { service } = configurer(JSON.stringify([{ action: 'manage', subject: 'all' }]));

    expect(service.can('delete', 'User')).toBe(true);
  });

  it.each([[null], ['pas du json'], ['{"a":1}']])(
    'n’autorise rien sans règles valides (%s)',
    (value) => {
      const { service } = configurer(value);

      expect(service.can('read', 'Course')).toBe(false);
    },
  );

  it('suit la connexion et la déconnexion', () => {
    const { service, user } = configurer(null);
    expect(service.can('read', 'Course')).toBe(false);

    user.set({ permissions: JSON.stringify([{ action: 'read', subject: 'Course' }]) });

    expect(service.can('read', 'Course')).toBe(true);
  });
});

@Component({
  imports: [CanDirective],
  template: `<button *appCan="['create', 'User']">Ajouter</button>`,
})
class Hote {}

describe('DirectivePeut', () => {
  it('affiche l’élément seulement si le droit existe', async () => {
    const user = signal({ permissions: '[]' });
    TestBed.configureTestingModule({
      providers: [{ provide: AuthenticationService, useValue: { user } }],
    });
    const fixture = TestBed.createComponent(Hote);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('button')).toBeNull();

    user.set({ permissions: JSON.stringify([{ action: 'manage', subject: 'all' }]) });
    fixture.detectChanges();
    expect(element.querySelector('button')).not.toBeNull();

    user.set({ permissions: '[]' });
    fixture.detectChanges();
    expect(element.querySelector('button')).toBeNull();
  });
});
