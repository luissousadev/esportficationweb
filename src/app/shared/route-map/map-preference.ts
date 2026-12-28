import { Injectable, signal } from '@angular/core';
import { readStored, writeStored } from '../../core/platform/storage';

const KEY = 'sportfication.map-streets.v1';

/** Whether the user agreed to load the street map from OpenStreetMap. Off by default. */
@Injectable({ providedIn: 'root' })
export class MapPreference {
  private readonly current = signal(readStored(KEY) === true);
  readonly streets = this.current.asReadonly();

  set(streets: boolean): void {
    this.current.set(streets);
    writeStored(KEY, streets);
  }
}
