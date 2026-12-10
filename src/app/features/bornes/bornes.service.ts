import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { Borne, BorneAvecCode, PageBornes, SaisieBorne, TAILLE_PAGE_BORNES } from './bornes.model';

const CHAMPS = 'id nom emplacement statut enLigne codeAppairage derniereActiviteLe creeLe';

const REQUETE_LISTER = `
  query ($filtre: FiltreBornesInput) {
    bornes(filtre: $filtre) { total elements { ${CHAMPS} } }
  }`;

const REQUETE_CREER = `
  mutation ($entree: CreerBorneInput!) {
    creerBorne(entree: $entree) { codeAppairage borne { ${CHAMPS} } }
  }`;

const REQUETE_REGENERER = `
  mutation ($id: ID!) {
    regenererCodeAppairage(id: $id) { codeAppairage borne { ${CHAMPS} } }
  }`;

const REQUETE_REVOQUER = `mutation ($id: ID!) { revoquerBorne(id: $id) { ${CHAMPS} } }`;

const REQUETE_SUPPRIMER = `mutation ($id: ID!) { supprimerBorne(id: $id) { id } }`;

@Injectable({ providedIn: 'root' })
export class BornesService {
  private readonly client = inject(ClientGraphql);

  lister(page = 1, taillePage = TAILLE_PAGE_BORNES): Observable<PageBornes> {
    return this.client
      .executer<{ bornes: PageBornes }>(REQUETE_LISTER, { filtre: { page, taillePage } })
      .pipe(map((donnees) => donnees.bornes));
  }

  creer(saisie: SaisieBorne): Observable<BorneAvecCode> {
    return this.client
      .executer<{ creerBorne: BorneAvecCode }>(REQUETE_CREER, { entree: saisie })
      .pipe(map((donnees) => donnees.creerBorne));
  }

  regenererCode(id: string): Observable<BorneAvecCode> {
    return this.client
      .executer<{ regenererCodeAppairage: BorneAvecCode }>(REQUETE_REGENERER, { id })
      .pipe(map((donnees) => donnees.regenererCodeAppairage));
  }

  revoquer(id: string): Observable<Borne> {
    return this.client
      .executer<{ revoquerBorne: Borne }>(REQUETE_REVOQUER, { id })
      .pipe(map((donnees) => donnees.revoquerBorne));
  }

  supprimer(id: string): Observable<void> {
    return this.client.executer<unknown>(REQUETE_SUPPRIMER, { id }).pipe(map(() => undefined));
  }
}
