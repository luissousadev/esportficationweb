import { Run } from './run.models';

/** Fictional runs. Change the version whenever the scenario changes. */
export const RUN_FIXTURE_VERSION = 1;

/** Weekly goal of 3: two completed runs (5 km and 8 km) and one not completed. */
export const DEMO_RUNS: readonly Run[] = [
  {
    id: 'demo-1',
    startedAt: '2026-12-22T06:40:00',
    durationSeconds: 1650,
    distanceKm: 5,
    status: 'completed',
    source: 'mock',
  },
  {
    id: 'demo-2',
    startedAt: '2026-12-24T07:10:00',
    durationSeconds: 2736,
    distanceKm: 8,
    status: 'completed',
    source: 'mock',
  },
  {
    id: 'demo-3',
    startedAt: '2026-12-25T07:30:00',
    durationSeconds: 540,
    distanceKm: null,
    status: 'incomplete',
    source: 'mock',
  },
];

/** Added only by the `goal-reached` scenario. */
export const THIRD_COMPLETED_RUN: Run = {
  id: 'demo-4',
  startedAt: '2026-12-26T08:00:00',
  durationSeconds: 1380,
  distanceKm: 4,
  status: 'completed',
  source: 'mock',
};
