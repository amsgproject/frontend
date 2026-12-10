import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import {
  FiltreUtilisateurs,
  PageUtilisateurs,
  SaisieUtilisateur,
  DetailUtilisateur,
  Utilisateur,
  ResultatEnvoiIdentifiants,
} from './utilisateurs.model';

const CHAMPS = 'id email prenom nom role actif doitChangerMotDePasse creeLe';

const REQUETE_LISTER = `
  query ($filtre: FiltreUtilisateursInput) {
    utilisateurs(filtre: $filtre) { total elements { ${CHAMPS} } }
  }`;

const REQUETE_CREER = `
  mutation ($entree: CreerUtilisateurInput!) {
    creerUtilisateur(entree: $entree) { courrielEnvoye utilisateur { ${CHAMPS} } }
  }`;

const REQUETE_DETAIL = `
  query ($id: ID!) {
    utilisateur(id: $id) { ${CHAMPS} modifieLe professeur { telephone } }
  }`;

const REQUETE_MODIFIER = `
  mutation ($id: ID!, $entree: ModifierUtilisateurInput!) {
    modifierUtilisateur(id: $id, entree: $entree) { ${CHAMPS} }
  }`;

const REQUETE_ACTIVATION = `
  mutation ($id: ID!, $actif: Boolean!) {
    changerActivationUtilisateur(id: $id, actif: $actif) { ${CHAMPS} }
  }`;

const REQUETE_SUPPRIMER = `
  mutation ($id: ID!) { supprimerUtilisateur(id: $id) { id } }`;

const REQUETE_REINITIALISER = `
  mutation ($id: ID!) {
    reinitialiserMotDePasseUtilisateur(id: $id) { courrielEnvoye utilisateur { ${CHAMPS} } }
  }`;

@Injectable({ providedIn: 'root' })
export class UtilisateursService {
  private readonly client = inject(ClientGraphql);

  lister(filtre: FiltreUtilisateurs): Observable<PageUtilisateurs> {
    const variables = {
      filtre: {
        page: filtre.page,
        taillePage: filtre.taillePage,
        ...(filtre.recherche.trim() && { recherche: filtre.recherche.trim() }),
        ...(filtre.role && { role: filtre.role }),
        ...(filtre.actif && { actif: filtre.actif === 'true' }),
      },
    };
    return this.client
      .executer<{ utilisateurs: PageUtilisateurs }>(REQUETE_LISTER, variables)
      .pipe(map((donnees) => donnees.utilisateurs));
  }

  trouver(id: string): Observable<DetailUtilisateur> {
    return this.client
      .executer<{ utilisateur: DetailUtilisateur }>(REQUETE_DETAIL, { id })
      .pipe(map((donnees) => donnees.utilisateur));
  }

  creer(saisie: SaisieUtilisateur): Observable<ResultatEnvoiIdentifiants> {
    return this.client
      .executer<{ creerUtilisateur: ResultatEnvoiIdentifiants }>(REQUETE_CREER, { entree: saisie })
      .pipe(map((donnees) => donnees.creerUtilisateur));
  }

  modifier(id: string, saisie: SaisieUtilisateur): Observable<Utilisateur> {
    const { email, prenom, nom, role, professeur } = saisie;
    return this.client
      .executer<{ modifierUtilisateur: Utilisateur }>(REQUETE_MODIFIER, {
        id,
        entree: { email, prenom, nom, role, ...(professeur && { professeur }) },
      })
      .pipe(map((donnees) => donnees.modifierUtilisateur));
  }

  changerActivation(id: string, actif: boolean): Observable<Utilisateur> {
    return this.client
      .executer<{ changerActivationUtilisateur: Utilisateur }>(REQUETE_ACTIVATION, { id, actif })
      .pipe(map((donnees) => donnees.changerActivationUtilisateur));
  }

  supprimer(id: string): Observable<void> {
    return this.client.executer<unknown>(REQUETE_SUPPRIMER, { id }).pipe(map(() => undefined));
  }

  reinitialiserMotDePasse(id: string): Observable<ResultatEnvoiIdentifiants> {
    return this.client
      .executer<{ reinitialiserMotDePasseUtilisateur: ResultatEnvoiIdentifiants }>(
        REQUETE_REINITIALISER,
        { id },
      )
      .pipe(map((donnees) => donnees.reinitialiserMotDePasseUtilisateur));
  }
}
