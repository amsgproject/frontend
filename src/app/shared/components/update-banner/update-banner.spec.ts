import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppUpdate } from '../../../core/pwa/app-update';
import { UpdateBanner } from './update-banner';

describe('UpdateBanner', () => {
  const show = (ready: boolean, apply = vi.fn()) => {
    TestBed.configureTestingModule({
      providers: [{ provide: AppUpdate, useValue: { ready: signal(ready), apply } }],
    });
    const fixture = TestBed.createComponent(UpdateBanner);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it("n'affiche rien tant qu'il n'y a pas de nouvelle version", () => {
    expect(show(false).textContent?.trim()).toBe('');
  });

  it('propose la mise à jour et la lance au clic', () => {
    const apply = vi.fn();
    const root = show(true, apply);

    expect(root.textContent).toContain('Une nouvelle version est disponible.');
    root.querySelector('button')?.click();

    expect(apply).toHaveBeenCalled();
  });
});
