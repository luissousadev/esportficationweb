import { isWithin } from '../platform/numbers';
import { WorkoutPlan, formatRest } from './workout';

/** A pace target, in seconds per km. */
export interface PacePart {
  target: number;
  /** Length of the stretch: meters, or seconds in a time workout. Absent in intervals. */
  size?: number;
}

/** Absent in a workout without a set pace. */
export type PacePlan =
  | { kind: 'steady'; target: number }
  /** One part per interval, or stretches that add up to the goal of the workout. */
  | { kind: 'varied'; parts: PacePart[] };

/** Provisional limits, from 2:00 to 20:00 min/km. */
export const PACE_LIMITS = { min: 120, max: 1200 } as const;
export const STRETCH_LIMITS = { min: 2, max: 20 } as const;
/** Provisional. Within this difference the runner is on pace. */
export const PACE_TOLERANCE_S = 5;

/** Total to be split into stretches: meters or seconds. */
export function planSize(plan: WorkoutPlan): number {
  return plan.kind === 'time' ? plan.minutes * 60 : plan.distanceM;
}

export function isTarget(value: number): boolean {
  return Number.isInteger(value) && isWithin(value, PACE_LIMITS);
}

/** Checks the saved values only. The pace may no longer match an edited workout. */
export function isPacePlan(value: unknown): value is PacePlan {
  const pace = value as PacePlan | null;
  if (pace?.kind === 'steady') return isTarget(pace.target);
  return (
    pace?.kind === 'varied' &&
    Array.isArray(pace.parts) &&
    pace.parts.length > 0 &&
    pace.parts.every((part) => isTarget(part?.target))
  );
}

/** False when the workout changed and its paces need a review. */
export function paceFits(plan: WorkoutPlan, pace: PacePlan | undefined): boolean {
  if (!pace || pace.kind === 'steady') return true;
  if (plan.kind === 'intervals') return pace.parts.length === plan.repetitions;
  const sizes = pace.parts.map((part) => part.size ?? 0);
  return (
    isWithin(sizes.length, STRETCH_LIMITS) &&
    sizes.every((size) => Number.isInteger(size) && size > 0) &&
    sizes.reduce((sum, size) => sum + size, 0) === planSize(plan)
  );
}

export function targetOf(pace: PacePlan, lapIndex: number): number {
  return pace.kind === 'steady' ? pace.target : (pace.parts[lapIndex] ?? pace.parts.at(-1)!).target;
}

/** Such as "5:30", in minutes per km. */
export function formatPace(secondsPerKm: number): string {
  const total = Math.round(secondsPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export type PaceState = 'on' | 'faster' | 'slower';

/** Compares only to inform. It never changes the goal of the workout. */
export function paceState(actual: number, target: number): PaceState {
  const difference = Math.round(actual) - Math.round(target);
  if (Math.abs(difference) <= PACE_TOLERANCE_S) return 'on';
  return difference > 0 ? 'slower' : 'faster';
}

/** Text of the comparison, so that the meaning never depends on color. */
export function comparePace(actual: number, target: number): string {
  const state = paceState(actual, target);
  if (state === 'on') return 'No ritmo';
  const difference = formatRest(Math.abs(Math.round(actual) - Math.round(target)));
  return `${difference}/km mais ${state === 'slower' ? 'lento' : 'rápido'}`;
}

/** Such as "Ritmo: 5:30 min/km" or "Ritmos por tiro". */
export function paceSummary({ plan, pace }: { plan: WorkoutPlan; pace?: PacePlan }): string {
  if (!pace) return 'Sem ritmo estabelecido';
  if (pace.kind === 'steady') return `Ritmo: ${formatPace(pace.target)} min/km`;
  return plan.kind === 'intervals' ? 'Ritmos por tiro' : 'Ritmos por trecho';
}

export interface MeasuredLap {
  distanceM: number;
  seconds: number;
  gapSeconds?: number;
}

/** Below this distance the pace varies too much to be shown. */
const MIN_LAP_M = 50;

/** Seconds per km of the laps together, or null when there is not enough distance. */
export function paceOf(laps: readonly MeasuredLap[]): number | null {
  const meters = laps.reduce((sum, lap) => sum + lap.distanceM, 0);
  const seconds = laps.reduce((sum, lap) => sum + lap.seconds - (lap.gapSeconds ?? 0), 0);
  return meters >= MIN_LAP_M && seconds > 0 ? (seconds / meters) * 1000 : null;
}

/** Expected pace up to this point: the targets weighted by the distance done at each one. */
export function expectedPace(pace: PacePlan, laps: readonly MeasuredLap[]): number {
  const meters = laps.reduce((sum, lap) => sum + lap.distanceM, 0);
  if (!meters) return targetOf(pace, 0);
  return laps.reduce((sum, lap, index) => sum + targetOf(pace, index) * lap.distanceM, 0) / meters;
}
