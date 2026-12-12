import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ComingSoonPage } from './coming-soon-page';

describe('ComingSoonPage', () => {
  it("annonce que l'écran arrive, sans donnée simulée", () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { title: 'Mes pointages', icon: 'clock', description: 'Plus tard.' },
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(ComingSoonPage);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Mes pointages');
    expect(text).toContain('Bientôt disponible');
    expect(text).toContain('Plus tard.');
  });
});
