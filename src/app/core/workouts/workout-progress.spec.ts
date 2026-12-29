import { Workout, WorkoutPlan, isPlan, planDetails } from './workout';
import { Mark, advanceWorkout, resultText, startWorkout, toResult } from './workout-progress';

const workout = (plan: WorkoutPlan): Workout => ({ id: 'w', name: '', date: null, plan });
const at = (seconds: number, distanceM: number): Mark => ({ ms: seconds * 1000, distanceM });
const intervals = (restSeconds: number, repetitions = 3) =>
  startWorkout(workout({ kind: 'intervals', repetitions, distanceM: 1000, restSeconds }));

describe('Workout progress', () => {
  it('should estimate the end of an interval between two GPS points', () => {
    const progress = advanceWorkout(intervals(60), at(302, 1010), at(298, 990));
    expect(progress).toMatchObject({ phase: 'rest', phaseStart: at(300, 1000) });
    expect(progress.laps).toEqual([{ distanceM: 1000, seconds: 300 }]);
  });

  it('should leave the rest out of the next interval', () => {
    let progress = advanceWorkout(intervals(60), at(300, 1000));
    progress = advanceWorkout(progress, at(359, 1050));
    expect(progress.phase).toBe('rest');
    progress = advanceWorkout(progress, at(360, 1050));
    expect(progress).toMatchObject({ phase: 'work', phaseStart: at(360, 1050) });
    progress = advanceWorkout(progress, at(650, 2050));
    expect(progress.laps[1]).toEqual({ distanceM: 1000, seconds: 290 });
  });

  it('should end right after the last interval, without a rest', () => {
    const progress = advanceWorkout(intervals(60, 1), at(300, 1000));
    expect(progress.phase).toBe('done');
    expect(toResult(progress, true).reached).toBe(true);
  });

  it('should give the excess distance to the next interval when there is no rest', () => {
    const progress = advanceWorkout(intervals(0), at(300, 1010), at(290, 960));
    expect(progress).toMatchObject({ phase: 'work', phaseStart: { distanceM: 1000 } });
    expect(progress.phaseStart.ms).toBeCloseTo(298_000);
  });

  it('should not reach a time goal without a measured distance', () => {
    const progress = advanceWorkout(startWorkout(workout({ kind: 'time', minutes: 1 })), at(75, 0));
    expect(progress).toMatchObject({ phase: 'done', laps: [{ seconds: 60 }] });
    expect(toResult(progress, false).reached).toBe(false);
  });

  it('should never show an unfinished distance as complete', () => {
    const result = toResult(startWorkout(workout({ kind: 'distance', distanceM: 5000 })), true);
    expect(resultText(result, { distanceKm: 4.998, durationSeconds: 1500 })).toBe(
      '4,99 km de 5 km',
    );
  });

  it('should check the limits of each format', () => {
    const plan = { kind: 'intervals', repetitions: 50, distanceM: 42_000, restSeconds: 600 };
    expect(isPlan(plan)).toBe(true);
    expect(isPlan({ ...plan, repetitions: 51 })).toBe(false);
    expect(isPlan({ ...plan, repetitions: 2.5 })).toBe(false);
    expect(isPlan({ ...plan, distanceM: 99 })).toBe(false);
    expect(isPlan({ ...plan, restSeconds: 601 })).toBe(false);
    expect(isPlan({ kind: 'time', minutes: 0 })).toBe(false);
    expect(isPlan({ kind: 'time', minutes: Number.NaN })).toBe(false);
    expect(isPlan({ kind: 'distance', distanceM: 100_001 })).toBe(false);
    expect(isPlan(null)).toBe(false);
  });

  it('should describe the workout', () => {
    const plan = { kind: 'intervals', repetitions: 10, distanceM: 400, restSeconds: 90 } as const;
    expect(planDetails(plan)).toBe('10 x 400 m = 4 km, descanso de 1 min 30 s');
    expect(planDetails({ ...plan, restSeconds: 0 })).toBe('10 x 400 m = 4 km, sem descanso');
  });
});
