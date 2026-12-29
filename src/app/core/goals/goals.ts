import { formatNumber, isWithin } from '../platform/numbers';

/** Shown in this order, after the workout. */
export const PERIODS = ['day', 'week', 'month'] as const;
export type Period = (typeof PERIODS)[number];

export type GoalUnit = 'runs' | 'km' | 'minutes';

/** One measure per period. The app never derives one goal from another. */
export interface Goal {
  unit: GoalUnit;
  target: number;
}

export type Goals = Record<Period, Goal | null>;

export const NO_GOALS: Goals = { day: null, week: null, month: null };

/** Plausibility limits only, to catch typing mistakes. Provisional. */
export const GOAL_LIMITS: Record<Period, Record<GoalUnit, { min: number; max: number }>> = {
  day: { runs: { min: 1, max: 10 }, km: { min: 0.1, max: 100 }, minutes: { min: 1, max: 600 } },
  week: { runs: { min: 1, max: 14 }, km: { min: 0.1, max: 500 }, minutes: { min: 1, max: 3000 } },
  month: {
    runs: { min: 1, max: 60 },
    km: { min: 0.1, max: 2000 },
    minutes: { min: 1, max: 12000 },
  },
};

export function isValidTarget(period: Period, unit: GoalUnit, target: number | null): boolean {
  return isWithin(target, GOAL_LIMITS[period][unit]) && (unit === 'km' || Number.isInteger(target));
}

export function isGoals(value: unknown): value is Goals {
  const goals = value as Goals | null | undefined;
  return (
    !!goals &&
    PERIODS.every((period) => {
      const goal = goals[period];
      if (goal === null) return true;
      return !!goal && goal.unit in GOAL_LIMITS[period]
        ? isValidTarget(period, goal.unit, goal.target)
        : false;
    })
  );
}

/** Amount with its unit, such as "3 corridas", "12,5 km" or "90 min". */
export function goalAmount(value: number, unit: GoalUnit): string {
  if (unit === 'runs') return `${value} ${value === 1 ? 'corrida' : 'corridas'}`;
  return `${formatNumber(value)} ${unit === 'km' ? 'km' : 'min'}`;
}
