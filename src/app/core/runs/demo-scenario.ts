import { InjectionToken } from '@angular/core';

export type DemoScenario = 'default' | 'goal-reached' | 'empty' | 'error';

const KEY = 'sportfication.demo-scenario';
const SCENARIOS: readonly string[] = ['default', 'goal-reached', 'empty', 'error'];

/** Chosen with `?scenario=` when the app opens, and kept until the tab closes. */
export const DEMO_SCENARIO = new InjectionToken<DemoScenario>('DEMO_SCENARIO', {
  providedIn: 'root',
  factory: () => {
    try {
      const requested = new URLSearchParams(location.search).get('scenario');
      if (requested && SCENARIOS.includes(requested)) sessionStorage.setItem(KEY, requested);
      const saved = sessionStorage.getItem(KEY);
      return saved && SCENARIOS.includes(saved) ? (saved as DemoScenario) : 'default';
    } catch {
      return 'default';
    }
  },
});
