import { Injectable, signal } from '@angular/core';
import { readStored, writeStored } from '../../core/platform/storage';

const KEY = 'sportfication.map-streets.v1';

/** Whether to load the street map from OpenStreetMap. On until the user hides it. */
@Injectable({ providedIn: 'root' })
export class MapPreference {
  private readonly current = signal(readStored(KEY) !== false);
  readonly streets = this.current.asReadonly();

  set(streets: boolean): void {
    this.current.set(streets);
    writeStored(KEY, streets);
  }
}
