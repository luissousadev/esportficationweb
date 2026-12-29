import { expectedPace, paceOf, targetOf } from '../workouts/pace';
import { Mark, WorkoutProgress, currentLap, paceLaps } from '../workouts/workout-progress';
import { RunSession, STOPPED_MS, instantPace, markAt } from './run-session';

export interface PaceReading {
  label: string;
  /** Seconds per km. Null while there is no reliable value. */
  actual: number | null;
  /** Null when there is nothing to compare with. */
  target: number | null;
}

export interface PaceReadings {
  instant: PaceReading;
  lap: PaceReading;
  total: PaceReading;
}

/** The three paces of a workout. Rests and what comes after the goal are never compared. */
export function readPaces(
  session: RunSession,
  progress: WorkoutProgress,
  now: number,
): PaceReadings {
  const { workout, phase } = progress;
  const { pace, plan } = workout;
  const isWorking = phase === 'work';
  const laps = paceLaps(progress, lastMark(session, now));
  const index = currentLap(progress);
  const target = pace && isWorking ? targetOf(pace, index) : null;
  const lapName = plan.kind === 'intervals' ? 'tiro' : pace?.kind === 'varied' ? 'trecho' : 'km';
  return {
    instant: { label: 'Instantâneo', actual: instantPace(session, now), target },
    lap: {
      label: `Volta (${lapName})`,
      actual: isWorking ? paceOf(laps.slice(index)) : null,
      target,
    },
    total: {
      label: 'Total do treino',
      actual: paceOf(laps),
      target: pace ? expectedPace(pace, laps) : null,
    },
  };
}

/** Ends the open lap at the last counted point: the time after it still has no distance. */
function lastMark(session: RunSession, now: number): Mark {
  const mark = markAt(session, now);
  const last = session.recent.at(-1);
  return last && mark.ms - last.ms <= STOPPED_MS ? last : mark;
}
