import { Injectable, computed, inject, signal } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  firstValueFrom,
  map,
  of,
  shareReplay,
  tap,
  throwError,
} from 'rxjs';
import { ClientGraphql } from '../api/client-graphql';
import { ResultatConnexion, SaisieProfil, UtilisateurConnecte } from './auth.model';
import { StockageJeton } from './jeton-acces';

const CHAMPS_SESSION = `
  accessToken
  expireDans
  utilisateur { id email prenom nom role doitChangerMotDePasse permissions }
`;

const MUTATION_CONNEXION = `
  mutation Connexion($entree: ConnexionInput!) {
    connexion(entree: $entree) { ${CHAMPS_SESSION} }
  }`;

const MUTATION_MODIFIER_PROFIL = `
  mutation ($entree: ModifierMonProfilInput!) {
    modifierMonProfil(entree: $entree) { id email prenom nom role doitChangerMotDePasse permissions }
  }`;

const MUTATION_RAFRAICHIR = `mutation { rafraichirSession { ${CHAMPS_SESSION} } }`;

const MUTATION_CHANGER_MOT_DE_PASSE = `
  mutation ($ancien: String, $nouveau: String!) {
    changerMonMotDePasse(ancienMotDePasse: $ancien, nouveauMotDePasse: $nouveau) { ${CHAMPS_SESSION} }
  }`;

@Injectable({ providedIn: 'root' })
export class ServiceAuthentification {
  private readonly client = inject(ClientGraphql);
  private readonly stockage = inject(StockageJeton);
  private rafraichissementEnCours?: Observable<void>;

  readonly utilisateur = signal<UtilisateurConnecte | null>(null);
  readonly connecte = computed(() => this.utilisateur() !== null);

  /** Au démarrage : le cookie de rafraîchissement permet de survivre à un rechargement de page. */
  restaurer(): Promise<void> {
    return firstValueFrom(this.rafraichir().pipe(catchError(() => of(undefined))));
  }

  connexion(email: string, motDePasse: string): Observable<UtilisateurConnecte> {
    return this.client
      .executer<{
        connexion: ResultatConnexion;
      }>(MUTATION_CONNEXION, { entree: { email, motDePasse } }, { publique: true })
      .pipe(
        tap((donnees) => this.appliquer(donnees.connexion)),
        map((donnees) => donnees.connexion.utilisateur),
      );
  }

  /** Un seul renouvellement à la fois : les requêtes simultanées attendent le même. */
  rafraichir(): Observable<void> {
    this.rafraichissementEnCours ??= this.client
      .executer<{ rafraichirSession: ResultatConnexion }>(
        MUTATION_RAFRAICHIR,
        {},
        { publique: true },
      )
      .pipe(
        tap((donnees) => this.appliquer(donnees.rafraichirSession)),
        map(() => undefined),
        catchError((erreur: unknown) => {
          this.vider();
          return throwError(() => erreur);
        }),
        finalize(() => (this.rafraichissementEnCours = undefined)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.rafraichissementEnCours;
  }

  deconnexion(): Observable<void> {
    return this.client.executer<unknown>('mutation { deconnexion }', {}, { publique: true }).pipe(
      catchError(() => of(null)),
      tap(() => this.vider()),
      map(() => undefined),
    );
  }

  changerMonMotDePasse(ancien: string | null, nouveau: string): Observable<UtilisateurConnecte> {
    return this.client
      .executer<{
        changerMonMotDePasse: ResultatConnexion;
      }>(MUTATION_CHANGER_MOT_DE_PASSE, { ancien, nouveau })
      .pipe(
        tap((donnees) => this.appliquer(donnees.changerMonMotDePasse)),
        map((donnees) => donnees.changerMonMotDePasse.utilisateur),
      );
  }

  /** Prénom, nom, e-mail ; le mot de passe actuel n'est exigé que pour changer d'e-mail. */
  modifierMonProfil(saisie: SaisieProfil): Observable<UtilisateurConnecte> {
    return this.client
      .executer<{ modifierMonProfil: UtilisateurConnecte }>(MUTATION_MODIFIER_PROFIL, {
        entree: saisie,
      })
      .pipe(
        map((donnees) => donnees.modifierMonProfil),
        tap((utilisateur) => this.utilisateur.set(utilisateur)),
      );
  }

  demanderReinitialisation(email: string): Observable<void> {
    return this.client
      .executer<unknown>(
        'mutation ($email: String!) { demanderReinitialisationMotDePasse(email: $email) }',
        { email },
        { publique: true },
      )
      .pipe(map(() => undefined));
  }

  reinitialiser(jeton: string, nouveauMotDePasse: string): Observable<void> {
    return this.client
      .executer<unknown>(
        'mutation ($jeton: String!, $nouveau: String!) { reinitialiserMotDePasse(jeton: $jeton, nouveauMotDePasse: $nouveau) }',
        { jeton, nouveau: nouveauMotDePasse },
        { publique: true },
      )
      .pipe(map(() => undefined));
  }

  private appliquer(resultat: ResultatConnexion): void {
    this.stockage.jeton.set(resultat.accessToken);
    this.utilisateur.set(resultat.utilisateur);
  }

  private vider(): void {
    this.stockage.jeton.set(null);
    this.utilisateur.set(null);
  }
}
