import { PaceState } from '../workouts/pace';
import { WorkoutResult } from '../workouts/workout-progress';

/** Instant pace against the target on each step of the route. `none` is a rest or no reading. */
export type PaceZone = PaceState | 'none';

export type RunStatus = 'completed' | 'incomplete';

/** Latitude and longitude. */
export type RoutePoint = readonly [number, number];

export interface Run {
  id: string;
  /** Local date and time, ISO 8601 without offset. */
  startedAt: string;
  /** Null means the value was not recorded. It must never be shown as zero. */
  durationSeconds: number | null;
  distanceKm: number | null;
  status: RunStatus;
  source: 'mock' | 'gps';
  /** Part of the duration without GPS, whose distance is unknown. */
  gapSeconds?: number;
  /** Personal data: it stays in this browser. */
  route?: RoutePoint[][];
  /** One per route point, only when the workout has a pace. */
  routeZones?: PaceZone[][];
  /** Absent in a free run. */
  workout?: WorkoutResult;
}
