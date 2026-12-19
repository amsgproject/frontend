import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';

export interface Room {
  id: string;
  name: string;
}

const QUERY_ALL = `query { rooms { id name } }`;
const MUTATION_CREATE = `mutation ($input: CreateRoomInput!) { createRoom(input: $input) { id name } }`;
const MUTATION_UPDATE = `
  mutation ($id: ID!, $input: UpdateRoomInput!) { updateRoom(id: $id, input: $input) { id name } }`;
const MUTATION_DELETE = `mutation ($id: ID!) { deleteRoom(id: $id) }`;

@Injectable({ providedIn: 'root' })
export class RoomsService {
  private readonly client = inject(ClientGraphql);

  findAll(): Observable<Room[]> {
    return this.client.run<{ rooms: Room[] }>(QUERY_ALL).pipe(map((d) => d.rooms));
  }

  create(name: string): Observable<Room> {
    return this.client
      .run<{ createRoom: Room }>(MUTATION_CREATE, { input: { name } })
      .pipe(map((d) => d.createRoom));
  }

  update(id: string, name: string): Observable<Room> {
    return this.client
      .run<{ updateRoom: Room }>(MUTATION_UPDATE, { id, input: { name } })
      .pipe(map((d) => d.updateRoom));
  }

  delete(id: string): Observable<boolean> {
    return this.client
      .run<{ deleteRoom: boolean }>(MUTATION_DELETE, { id })
      .pipe(map((d) => d.deleteRoom));
  }
}
