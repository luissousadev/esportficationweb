import { formatNumber, isWithin } from '../platform/numbers';
import { PacePlan, isPacePlan, paceFits } from './pace';

export type WorkoutPlan =
  | { kind: 'intervals'; repetitions: number; distanceM: number; restSeconds: number }
  | { kind: 'time'; minutes: number }
  | { kind: 'distance'; distanceM: number };

export type WorkoutKind = WorkoutPlan['kind'];

/** A workout has its own goal, independent of the day, week, and month goals. */
export interface Workout {
  id: string;
  /** Optional. An empty name falls back to the summary. */
  name: string;
  /** Planned local date, YYYY-MM-DD, or null. */
  date: string | null;
  plan: WorkoutPlan;
  /** Absent when no pace is set. */
  pace?: PacePlan;
}

/** Provisional limits, to catch typing mistakes. */
export const WORKOUT_LIMITS = {
  repetitions: { min: 1, max: 50 },
  repetitionM: { min: 100, max: 42_000 },
  restSeconds: { min: 0, max: 600 },
  minutes: { min: 1, max: 600 },
  distanceM: { min: 100, max: 100_000 },
  nameLength: 40,
} as const;

export const WORKOUT_KINDS = [
  { value: 'intervals', label: 'Intervalado' },
  { value: 'time', label: 'Tempo' },
  { value: 'distance', label: 'Distância' },
] as const;

export function isPlan(value: unknown): value is WorkoutPlan {
  const plan = value as WorkoutPlan | null;
  const isWhole = (number: number, limit: { min: number; max: number }) =>
    Number.isInteger(number) && isWithin(number, limit);
  switch (plan?.kind) {
    case 'intervals':
      return (
        isWhole(plan.repetitions, WORKOUT_LIMITS.repetitions) &&
        isWhole(plan.distanceM, WORKOUT_LIMITS.repetitionM) &&
        isWhole(plan.restSeconds, WORKOUT_LIMITS.restSeconds)
      );
    case 'time':
      return isWhole(plan.minutes, WORKOUT_LIMITS.minutes);
    case 'distance':
      return isWhole(plan.distanceM, WORKOUT_LIMITS.distanceM);
    default:
      return false;
  }
}

export function isWorkout(value: unknown): value is Workout {
  const workout = value as Workout | null;
  return (
    typeof workout?.id === 'string' &&
    typeof workout.name === 'string' &&
    (workout.date === null || /^\d{4}-\d{2}-\d{2}$/.test(workout.date)) &&
    isPlan(workout.plan) &&
    (workout.pace === undefined || isPacePlan(workout.pace))
  );
}

/** Meters below 1 km, such as "400 m". */
export function formatMeters(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${formatNumber(meters / 1000, 3)} km`;
}

export function formatRest(seconds: number): string {
  if (!seconds) return 'sem descanso';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [minutes ? `${minutes} min` : '', rest ? `${rest} s` : ''].filter(Boolean).join(' ');
}

/** Short summary: "10 x 1 km", "30 min" or "5 km". */
export function planSummary(plan: WorkoutPlan): string {
  switch (plan.kind) {
    case 'intervals':
      return `${plan.repetitions} x ${formatMeters(plan.distanceM)}`;
    case 'time':
      return `${plan.minutes} min`;
    case 'distance':
      return formatMeters(plan.distanceM);
  }
}

/** Full summary, such as "10 x 1 km = 10 km, descanso de 1 min". */
export function planDetails(plan: WorkoutPlan): string {
  switch (plan.kind) {
    case 'intervals': {
      const total = formatMeters(plan.repetitions * plan.distanceM);
      const rest = plan.restSeconds
        ? `descanso de ${formatRest(plan.restSeconds)}`
        : 'sem descanso';
      return `${planSummary(plan)} = ${total}, ${rest}`;
    }
    case 'time':
      return `Correr por ${plan.minutes} min. O app mede a distância.`;
    case 'distance':
      return `Correr ${formatMeters(plan.distanceM)}. O app mede o tempo.`;
  }
}

/** The workout changed after its paces were set. It cannot start before a review. */
export function needsPaceReview({ plan, pace }: Workout): boolean {
  return !paceFits(plan, pace);
}

export function workoutName(workout: Workout): string {
  return workout.name || planSummary(workout.plan);
}
