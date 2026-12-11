import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import {
  UserFilter,
  UsersPageData,
  UserInput,
  UserDetail,
  User,
  CredentialsDeliveryResult,
} from './utilisateurs.model';

const FIELDS = 'id email firstName lastName role active mustChangePassword createdAt';

const LIST_QUERY = `
  query ($filter: UserFilterInput) {
    users(filter: $filter) { total elements { ${FIELDS} } }
  }`;

const CREATE_QUERY = `
  mutation ($input: CreateUserInput!) {
    createUser(input: $input) { emailSent user { ${FIELDS} } }
  }`;

const REQUETE_DETAIL = `
  query ($id: ID!) {
    user(id: $id) { ${FIELDS} updatedAt teacher { phone } }
  }`;

const UPDATE_QUERY = `
  mutation ($id: ID!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) { ${FIELDS} }
  }`;

const REQUETE_ACTIVATION = `
  mutation ($id: ID!, $active: Boolean!) {
    changeUserActivation(id: $id, active: $active) { ${FIELDS} }
  }`;

const DELETE_QUERY = `
  mutation ($id: ID!) { deleteUser(id: $id) { id } }`;

const RESET_QUERY = `
  mutation ($id: ID!) {
    resetUserPassword(id: $id) { emailSent user { ${FIELDS} } }
  }`;

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly client = inject(ClientGraphql);

  list(filter: UserFilter): Observable<UsersPageData> {
    const variables = {
      filter: {
        page: filter.page,
        pageSize: filter.pageSize,
        ...(filter.search.trim() && { search: filter.search.trim() }),
        ...(filter.role && { role: filter.role }),
        ...(filter.active && { active: filter.active === 'true' }),
      },
    };
    return this.client
      .run<{ users: UsersPageData }>(LIST_QUERY, variables)
      .pipe(map((data) => data.users));
  }

  find(id: string): Observable<UserDetail> {
    return this.client
      .run<{ user: UserDetail }>(REQUETE_DETAIL, { id })
      .pipe(map((data) => data.user));
  }

  create(entry: UserInput): Observable<CredentialsDeliveryResult> {
    return this.client
      .run<{ createUser: CredentialsDeliveryResult }>(CREATE_QUERY, { input: entry })
      .pipe(map((data) => data.createUser));
  }

  update(id: string, entry: UserInput): Observable<User> {
    const { email, firstName, lastName, role, teacher } = entry;
    return this.client
      .run<{ updateUser: User }>(UPDATE_QUERY, {
        id,
        input: { email, firstName, lastName, role, ...(teacher && { teacher }) },
      })
      .pipe(map((data) => data.updateUser));
  }

  changeActivation(id: string, active: boolean): Observable<User> {
    return this.client
      .run<{ changeUserActivation: User }>(REQUETE_ACTIVATION, { id, active })
      .pipe(map((data) => data.changeUserActivation));
  }

  delete(id: string): Observable<void> {
    return this.client.run<unknown>(DELETE_QUERY, { id }).pipe(map(() => undefined));
  }

  resetPassword(id: string): Observable<CredentialsDeliveryResult> {
    return this.client
      .run<{ resetUserPassword: CredentialsDeliveryResult }>(RESET_QUERY, { id })
      .pipe(map((data) => data.resetUserPassword));
  }
}
