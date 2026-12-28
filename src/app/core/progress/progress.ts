import { Run } from '../runs/run.models';

/*
 * PROVISIONAL RULES, pending confirmation by the Product Owner:
 * - A valid run is completed and has a recorded distance and duration.
 * - The week starts on Monday and ends on Sunday, in local time.
 */

export interface WeekSummary {
  start: Date;
  /** Last day of the week, inclusive. */
  end: Date;
  completed: number;
  /** Runs in the period that do not count. */
  excluded: number;
  /** Null when there is no valid run, so that absence is not shown as zero. */
  distanceKm: number | null;
  durationSeconds: number | null;
  longestKm: number | null;
  gapSeconds: number;
}

export interface GoalProgress {
  completed: number;
  target: number;
  percent: number;
  remaining: number;
  reached: boolean;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date: Date): Date {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function isValidRun(run: Run): boolean {
  return run.status === 'completed' && (run.distanceKm ?? 0) > 0 && (run.durationSeconds ?? 0) > 0;
}

export function runsInWeek(runs: readonly Run[], weekStart: Date): Run[] {
  const nextWeek = addDays(weekStart, 7);
  return runs.filter((run) => {
    const date = new Date(run.startedAt);
    return date >= weekStart && date < nextWeek;
  });
}

export function summarizeWeek(runs: readonly Run[], weekStart: Date): WeekSummary {
  const inWeek = runsInWeek(runs, weekStart);
  const valid = inWeek.filter(isValidRun);
  const total = (pick: (run: Run) => number | null): number | null =>
    valid.length ? valid.reduce((sum, run) => sum + (pick(run) ?? 0), 0) : null;
  return {
    start: weekStart,
    end: addDays(weekStart, 6),
    completed: valid.length,
    excluded: inWeek.length - valid.length,
    distanceKm: total((run) => run.distanceKm),
    durationSeconds: total((run) => run.durationSeconds),
    gapSeconds: valid.reduce((sum, run) => sum + (run.gapSeconds ?? 0), 0),
    longestKm: valid.length ? Math.max(...valid.map((run) => run.distanceKm ?? 0)) : null,
  };
}

export function goalProgress(completed: number, target: number): GoalProgress {
  return {
    completed,
    target,
    percent: Math.min(100, Math.round((completed / target) * 100)),
    remaining: Math.max(0, target - completed),
    reached: completed >= target,
  };
}
