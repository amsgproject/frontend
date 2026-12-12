import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ClientGraphql } from '../../core/api/client-graphql';
import { Setting } from './parametrage.model';

const FIELDS = 'key group label description unit value defaultValue min max customized';

const LIST_QUERY = `query { settings { ${FIELDS} } }`;

const UPDATE_QUERY = `
  mutation ($input: UpdateSettingInput!) {
    updateSetting(input: $input) { ${FIELDS} }
  }`;

const RESET_QUERY = `mutation ($key: String!) { resetSetting(key: $key) { ${FIELDS} } }`;

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly client = inject(ClientGraphql);

  list(): Observable<Setting[]> {
    return this.client.run<{ settings: Setting[] }>(LIST_QUERY).pipe(map((data) => data.settings));
  }

  update(key: string, value: number): Observable<Setting> {
    return this.client
      .run<{ updateSetting: Setting }>(UPDATE_QUERY, { input: { key, value } })
      .pipe(map((data) => data.updateSetting));
  }

  reset(key: string): Observable<Setting> {
    return this.client
      .run<{ resetSetting: Setting }>(RESET_QUERY, { key })
      .pipe(map((data) => data.resetSetting));
  }
}
