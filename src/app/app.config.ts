import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { rechargerSiNouvelleVersion } from './core/pwa/rechargement-apres-deploiement';
import { RAFRAICHISSEUR_SESSION } from './core/auth/jeton-acces';
import { isTerminalDevicePath } from './core/auth/page-borne';
import { AuthenticationService } from './core/auth/service-authentification';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withNavigationErrorHandler(rechargerSiNouvelleVersion)),
    provideHttpClient(withFetch()),
    // Installation sur le téléphone et chargement rapide. Jamais de cache des appels GraphQL : l'API reste la seule source.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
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
