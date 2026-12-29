import { Workout, formatMeters, isWorkout } from './workout';

/** A finished lap: an interval, a stretch, a km, or the whole goal of the workout. */
export interface Lap {
  distanceM: number;
  seconds: number;
  /** Part of the time without GPS, whose distance is unknown. It is left out of the pace. */
  gapSeconds?: number;
}

/** Active time and distance of the run, which stop during pauses. */
export interface Mark {
  ms: number;
  distanceM: number;
  /** Part of the time without GPS. */
  gapMs?: number;
}

/** Where the runner is in the workout. It is saved with the open run. */
export interface WorkoutProgress {
  /** Copy made at the start. Later changes to the workout do not affect the run. */
  workout: Workout;
  phase: 'work' | 'rest' | 'done';
  phaseStart: Mark;
  /** Finished intervals, or the finished goal of the other formats. */
  laps: Lap[];
  /** Pace laps of the time and distance formats: stretches or km. */
  splits?: Lap[];
  splitStart?: Mark;
}

/** Result saved with the run. It is separate from the status of the run. */
export interface WorkoutResult {
  workout: Workout;
  reached: boolean;
  laps: Lap[];
  /** Every lap with its pace, including the one that was open at the end. */
  paceLaps?: Lap[];
}

const KM_M = 1000;

export function startWorkout(workout: Workout): WorkoutProgress {
  const start: Mark = { ms: 0, distanceM: 0, gapMs: 0 };
  const hasSplits = workout.plan.kind !== 'intervals';
  return {
    workout,
    phase: 'work',
    phaseStart: start,
    laps: [],
    ...(hasSplits && { splits: [], splitStart: start }),
  };
}

/**
 * Moves through the steps up to the current mark. `previous` is the last GPS point that counted:
 * the moment an interval ends is estimated between the two, and the excess goes to the next step.
 */
export function advanceWorkout(
  progress: WorkoutProgress,
  now: Mark,
  previous: Mark = now,
): WorkoutProgress {
  let current = progress;
  for (;;) {
    const next = nextStep(current, now, previous);
    if (!next) return current;
    current = next;
  }
}

function nextStep(progress: WorkoutProgress, now: Mark, previous: Mark): WorkoutProgress | null {
  const { phase, phaseStart, laps } = progress;
  const { plan } = progress.workout;
  if (phase === 'done') return null;

  if (phase === 'rest') {
    const end = phaseStart.ms + (plan.kind === 'intervals' ? plan.restSeconds * 1000 : 0);
    if (now.ms < end) return null;
    return { ...progress, phase: 'work', phaseStart: { ...now, ms: end } };
  }

  const goal =
    plan.kind === 'time'
      ? reachedTime(phaseStart, plan.minutes * 60, now)
      : reachedDistance(phaseStart, plan.distanceM, now, previous);

  const split = nextSplit(progress, now, previous);
  if (split && (!goal || split.distanceM < goal.distanceM || split.ms < goal.ms)) {
    return closeSplit(progress, split);
  }
  if (!goal) return null;

  const closed = closeSplit(progress, goal);
  const done = [...laps, lapBetween(phaseStart, goal)];
  const isLast = plan.kind !== 'intervals' || done.length >= plan.repetitions;
  const phaseAfter = isLast ? 'done' : plan.restSeconds ? 'rest' : 'work';
  return { ...closed, phase: phaseAfter, phaseStart: goal, laps: done };
}

/** End of the open pace lap: the stretch, or each km when there are none. */
function nextSplit(progress: WorkoutProgress, now: Mark, previous: Mark): Mark | null {
  const { splits, splitStart } = progress;
  const { pace, plan } = progress.workout;
  if (!splits || !splitStart) return null;
  if (pace?.kind !== 'varied') return reachedDistance(splitStart, KM_M, now, previous);
  const size = pace.parts[splits.length]?.size;
  if (!size) return null;
  return plan.kind === 'time'
    ? reachedTime(splitStart, size, now)
    : reachedDistance(splitStart, size, now, previous);
}

function closeSplit(progress: WorkoutProgress, end: Mark): WorkoutProgress {
  const { splits, splitStart } = progress;
  if (!splits || !splitStart || end.ms <= splitStart.ms) return progress;
  return { ...progress, splits: [...splits, lapBetween(splitStart, end)], splitStart: end };
}

function reachedTime(start: Mark, seconds: number, now: Mark): Mark | null {
  const end = start.ms + seconds * 1000;
  return now.ms < end ? null : { ...now, ms: end };
}

function reachedDistance(start: Mark, meters: number, now: Mark, previous: Mark): Mark | null {
  const end = start.distanceM + meters;
  if (now.distanceM < end) return null;
  return { ...now, distanceM: end, ms: crossedAt(end, previous, now, start.ms) };
}

export function lapBetween(start: Mark, end: Mark): Lap {
  const gapSeconds = ((end.gapMs ?? 0) - (start.gapMs ?? 0)) / 1000;
  return {
    distanceM: end.distanceM - start.distanceM,
    seconds: (end.ms - start.ms) / 1000,
    ...(gapSeconds > 0 && { gapSeconds }),
  };
}

function crossedAt(distanceM: number, previous: Mark, now: Mark, notBefore: number): number {
  const step = now.distanceM - previous.distanceM;
  const share = step > 0 ? (distanceM - previous.distanceM) / step : 1;
  const ms = previous.ms + (now.ms - previous.ms) * Math.min(1, Math.max(0, share));
  return Math.max(notBefore, ms);
}

export function skipRest(progress: WorkoutProgress, now: Mark): WorkoutProgress {
  return progress.phase === 'rest' ? { ...progress, phase: 'work', phaseStart: now } : progress;
}

/** Position of the open lap, which is also the position of its target. */
export function currentLap({ splits, laps }: WorkoutProgress): number {
  return (splits ?? laps).length;
}

/**
 * Pace laps so far. `now` adds the open one, which ends at the goal, never during a rest.
 * In intervals each interval is a lap, so the rest is always left out.
 */
export function paceLaps(progress: WorkoutProgress, now: Mark | null): Lap[] {
  const { laps, phase, phaseStart, splits, splitStart } = progress;
  const closed = splits ?? laps;
  const start = splitStart ?? phaseStart;
  if (!now || phase !== 'work' || now.ms <= start.ms) return closed;
  return [...closed, lapBetween(start, now)];
}

/** Without a measured distance the goal is never reached. */
export function toResult(
  progress: WorkoutProgress,
  measured: boolean,
  end: Mark | null = null,
): WorkoutResult {
  const { workout, laps } = progress;
  return {
    workout,
    laps,
    reached: measured && progress.phase === 'done',
    paceLaps: paceLaps(progress, end),
  };
}

/** What was done against the goal, such as "7 de 10 tiros" or "3,2 km de 5 km". */
export function resultText(
  result: WorkoutResult,
  run: { distanceKm: number | null; durationSeconds: number | null },
): string {
  const { plan } = result.workout;
  const lap = result.laps[0];
  switch (plan.kind) {
    case 'intervals':
      return `${result.laps.length} de ${plan.repetitions} ${plan.repetitions === 1 ? 'tiro' : 'tiros'}`;
    case 'time': {
      const minutes = lap ? plan.minutes : Math.floor((run.durationSeconds ?? 0) / 60);
      const meters = lap ? lap.distanceM : (run.distanceKm ?? 0) * 1000;
      const distance = meters ? `, com ${formatMeters(floor10(meters))}` : '';
      return `${minutes} de ${plan.minutes} min${distance}`;
    }
    case 'distance': {
      const meters = lap ? plan.distanceM : floor10((run.distanceKm ?? 0) * 1000);
      return `${formatMeters(meters)} de ${formatMeters(plan.distanceM)}`;
    }
  }
}

/** Rounds down to 10 m, so that an unfinished goal never looks finished. */
function floor10(meters: number): number {
  return Math.floor(meters / 10) * 10;
}

export function isWorkoutProgress(value: unknown): value is WorkoutProgress {
  const progress = value as WorkoutProgress | null;
  return (
    isWorkout(progress?.workout) &&
    ['work', 'rest', 'done'].includes(progress.phase) &&
    Number.isFinite(progress.phaseStart?.ms) &&
    Number.isFinite(progress.phaseStart?.distanceM) &&
    Array.isArray(progress.laps)
  );
}
