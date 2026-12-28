export type RunStatus = 'completed' | 'incomplete';

export interface Run {
  id: string;
  /** Local date and time, ISO 8601 without offset. */
  startedAt: string;
  /** Null means the value was not recorded. It must never be shown as zero. */
  durationSeconds: number | null;
  distanceKm: number | null;
  status: RunStatus;
  source: 'mock' | 'gps';
}
