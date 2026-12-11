import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { RAFRAICHISSEUR_SESSION } from './core/auth/jeton-acces';
import { ServiceAuthentification } from './core/auth/service-authentification';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch()),
    {
      provide: RAFRAICHISSEUR_SESSION,
      useFactory: () => {
        const auth = inject(ServiceAuthentification);
        return () => auth.rafraichir();
      },
    },
    // La session est restaurée (cookie de rafraîchissement) avant le premier affichage,
    // sauf sur la page de la borne : un appareil de pointage n'est pas un utilisateur.
    provideAppInitializer(() =>
      globalThis.location?.pathname.startsWith('/borne')
        ? undefined
        : inject(ServiceAuthentification).restaurer(),
    ),
  ],
};
