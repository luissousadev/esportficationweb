import { Goal, GoalUnit, Period } from '../goals/goals';
import { Run } from '../runs/run.models';

/*
 * PROVISIONAL RULES, pending confirmation by the Product Owner:
 * - A valid run is completed and has a recorded distance and duration.
 * - The week starts on Monday and ends on Sunday, and the month is the calendar month, in local time.
 * - A run counts once in each period, by the time it started, with or without a workout.
 */

export interface PeriodSummary {
  start: Date;
  /** Last day of the period, inclusive. */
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
  unit: GoalUnit;
  /** In the unit of the goal. */
  done: number;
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

/** Start of the period and of the next one. */
export function periodRange(period: Period, date: Date): { start: Date; next: Date } {
  if (period === 'month') {
    const month = (offset: number) => new Date(date.getFullYear(), date.getMonth() + offset, 1);
    return { start: month(0), next: month(1) };
  }
  const start = period === 'week' ? startOfWeek(date) : addDays(date, 0);
  return { start, next: addDays(start, period === 'week' ? 7 : 1) };
}

export function isValidRun(run: Run): boolean {
  return run.status === 'completed' && (run.distanceKm ?? 0) > 0 && (run.durationSeconds ?? 0) > 0;
}

export function runsBetween(runs: readonly Run[], start: Date, next: Date): Run[] {
  return runs.filter((run) => {
    const date = new Date(run.startedAt);
    return date >= start && date < next;
  });
}

export function runsInWeek(runs: readonly Run[], weekStart: Date): Run[] {
  return runsBetween(runs, weekStart, addDays(weekStart, 7));
}

export function summarizeWeek(runs: readonly Run[], weekStart: Date): PeriodSummary {
  return summarize(runs, weekStart, addDays(weekStart, 7));
}

export function summarize(runs: readonly Run[], start: Date, next: Date): PeriodSummary {
  const inPeriod = runsBetween(runs, start, next);
  const valid = inPeriod.filter(isValidRun);
  const total = (pick: (run: Run) => number | null): number | null =>
    valid.length ? valid.reduce((sum, run) => sum + (pick(run) ?? 0), 0) : null;
  return {
    start,
    end: addDays(next, -1),
    completed: valid.length,
    excluded: inPeriod.length - valid.length,
    distanceKm: total((run) => run.distanceKm),
    durationSeconds: total((run) => run.durationSeconds),
    gapSeconds: valid.reduce((sum, run) => sum + (run.gapSeconds ?? 0), 0),
    longestKm: valid.length ? Math.max(...valid.map((run) => run.distanceKm ?? 0)) : null,
  };
}

/** Rounds so that a goal that was not reached never looks complete. */
export function goalProgress(summary: PeriodSummary, { unit, target }: Goal): GoalProgress {
  const amounts: Record<GoalUnit, number> = {
    runs: summary.completed,
    km: Math.round((summary.distanceKm ?? 0) * 1000) / 1000,
    minutes: (summary.durationSeconds ?? 0) / 60,
  };
  const exact = amounts[unit];
  const reached = exact >= target;
  const digits = unit === 'km' ? 100 : 1;
  const done = Math.floor(exact * digits + 1e-6) / digits;
  return {
    unit,
    done,
    target,
    percent: reached ? 100 : Math.min(99, Math.round((exact / target) * 100)),
    remaining: reached ? 0 : Math.round((target - done) * digits) / digits,
    reached,
  };
}
