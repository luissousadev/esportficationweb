import { InjectionToken } from '@angular/core';

/** Fixed test clock: the demo always happens on Saturday, December 26, 2026. */
export const DEMO_NOW = '2026-12-26T18:00:00';

export const CLOCK = new InjectionToken<() => Date>('CLOCK', {
  providedIn: 'root',
  factory: () => () => new Date(DEMO_NOW),
});
