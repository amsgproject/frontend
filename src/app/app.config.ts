import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { RAFRAICHISSEUR_SESSION } from './core/auth/jeton-acces';
import { isTerminalDevicePath } from './core/auth/page-borne';
import { AuthenticationService } from './core/auth/service-authentification';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch()),
    {
      provide: RAFRAICHISSEUR_SESSION,
      useFactory: () => {
        const auth = inject(AuthenticationService);
        return () => auth.refresh();
      },
    },
    // La session est restaurée (cookie de rafraîchissement) avant le premier affichage,
    // sauf sur la page de la borne : un appareil de pointage n'est pas un utilisateur.
    provideAppInitializer(() =>
      isTerminalDevicePath(globalThis.location?.pathname)
        ? undefined
        : inject(AuthenticationService).restaurer(),
    ),
  ],
};
