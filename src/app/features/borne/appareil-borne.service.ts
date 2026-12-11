import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { QrBorne, SessionBorne } from './borne.model';

const MUTATION_APPAIRER = `
  mutation ($entree: AppairerBorneInput!) {
    appairerBorne(entree: $entree) { sessionExpireLe borne { nom emplacement } }
  }`;

const REQUETE_QR = `
  query { qrBorne { contenu expireDansMs rotationSecondes nomBorne emplacementBorne } }`;

/**
 * La borne n'est pas un utilisateur : pas de jeton d'accès. Son identité est un cookie HttpOnly
 * posé par l'API à l'appairage, que ce code ne peut ni lire ni stocker.
 */
@Injectable({ providedIn: 'root' })
export class AppareilBorneService {
  private readonly client = inject(ClientGraphql);

  appairer(code: string): Observable<SessionBorne> {
    return this.client
      .executer<{ appairerBorne: SessionBorne }>(
        MUTATION_APPAIRER,
        { entree: { code } },
        { publique: true },
      )
      .pipe(map((donnees) => donnees.appairerBorne));
  }

  lireQr(): Observable<QrBorne> {
    return this.client
      .executer<{ qrBorne: QrBorne }>(REQUETE_QR, {}, { publique: true })
      .pipe(map((donnees) => donnees.qrBorne));
  }
}
