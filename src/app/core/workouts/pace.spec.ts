import { addFix, instantPace, pauseSession, startSession, toRun } from '../tracking/run-session';
import { readPaces } from '../tracking/pace-readings';
import { PacePlan, comparePace, expectedPace, paceFits, paceOf, paceSummary } from './pace';
import { Workout, WorkoutPlan, isWorkout } from './workout';
import { Mark, advanceWorkout, paceLaps, startWorkout } from './workout-progress';

const INTERVALS: WorkoutPlan = {
  kind: 'intervals',
  repetitions: 3,
  distanceM: 100,
  restSeconds: 30,
};
const FIVE_KM: WorkoutPlan = { kind: 'distance', distanceM: 5000 };
const varied = (...parts: [number, number?][]): PacePlan => ({
  kind: 'varied',
  parts: parts.map(([target, size]) => ({ target, ...(size && { size }) })),
});
const workout = (plan: WorkoutPlan, pace?: PacePlan): Workout => ({
  id: 'w',
  name: '',
  date: null,
  plan,
  ...(pace && { pace }),
});
const at = (seconds: number, distanceM: number, gapMs = 0): Mark => ({
  ms: seconds * 1000,
  distanceM,
  gapMs,
});

describe('Pace', () => {
  it('should compare in text, with a tolerance of 5 seconds', () => {
    expect(comparePace(335, 330)).toBe('No ritmo');
    expect(comparePace(325, 330)).toBe('No ritmo');
    expect(comparePace(342, 330)).toBe('12 s/km mais lento');
    expect(comparePace(260, 330)).toBe('1 min 10 s/km mais rápido');
  });

  it('should only fit a workout with the same parts', () => {
    expect(paceFits(INTERVALS, varied([300], [290], [280]))).toBe(true);
    expect(paceFits(INTERVALS, varied([300], [290]))).toBe(false);
    expect(paceFits(FIVE_KM, varied([330, 2000], [300, 3000]))).toBe(true);
    expect(paceFits(FIVE_KM, varied([330, 2000], [300, 2000]))).toBe(false);
    expect(paceFits(FIVE_KM, varied([330, 5000]))).toBe(false);
    expect(paceFits({ kind: 'time', minutes: 30 }, varied([330, 600], [300, 1200]))).toBe(true);
    expect(paceFits(INTERVALS, { kind: 'steady', target: 300 })).toBe(true);
  });

  it('should accept workouts without a pace and refuse a pace out of the limits', () => {
    expect(paceSummary(workout(FIVE_KM))).toBe('Sem ritmo estabelecido');
    expect(isWorkout(workout(FIVE_KM))).toBe(true);
    expect(isWorkout(workout(FIVE_KM, { kind: 'steady', target: 330 }))).toBe(true);
    expect(isWorkout(workout(FIVE_KM, { kind: 'steady', target: 60 }))).toBe(false);
  });

  it('should close a lap at each km, at each stretch, and at the goal', () => {
    let steady = startWorkout(workout(FIVE_KM, { kind: 'steady', target: 330 }));
    steady = advanceWorkout(steady, at(660, 2200), at(0, 0));
    expect(steady.splits).toEqual([
      { distanceM: 1000, seconds: 300 },
      { distanceM: 1000, seconds: 300 },
    ]);
    let parts = startWorkout(workout(FIVE_KM, varied([330, 2000], [300, 3000])));
    parts = advanceWorkout(parts, at(1500, 5200), at(0, 0));
    expect(parts.phase).toBe('done');
    expect(parts.splits!.map(({ distanceM }) => distanceM)).toEqual([2000, 3000]);
    // What comes after the goal does not change the laps.
    expect(paceLaps(parts, at(3000, 6000))).toHaveLength(2);
  });

  it('should split a time workout by its stretches', () => {
    const plan: WorkoutPlan = { kind: 'time', minutes: 3 };
    let progress = startWorkout(workout(plan, varied([360, 60], [300, 120])));
    progress = advanceWorkout(progress, at(60, 180));
    progress = advanceWorkout(progress, at(180, 580));
    expect(progress.phase).toBe('done');
    expect(progress.splits).toEqual([
      { distanceM: 180, seconds: 60 },
      { distanceM: 400, seconds: 120 },
    ]);
  });

  it('should weigh the expected total by distance, and hide what is not reliable', () => {
    const pace = varied([360, 1000], [300, 4000]);
    const laps = [
      { distanceM: 1000, seconds: 360 },
      { distanceM: 3000, seconds: 900 },
    ];
    expect(expectedPace(pace, laps)).toBe(315);
    expect(paceOf(laps)).toBe(315);
    expect(paceOf([{ distanceM: 49, seconds: 20 }])).toBeNull();
    expect(paceOf([{ distanceM: 1000, seconds: 400, gapSeconds: 100 }])).toBe(300);
  });

  it('should leave rests out of the total and of the comparison', () => {
    let progress = startWorkout(workout(INTERVALS, { kind: 'steady', target: 300 }));
    progress = advanceWorkout(progress, at(30, 100));
    expect(progress.phase).toBe('rest');
    expect(paceLaps(progress, at(50, 120))).toEqual([{ distanceM: 100, seconds: 30 }]);
    const readings = readPaces(startSession('a', 0), progress, 0);
    expect(readings.instant.target).toBeNull();
    expect(readings.lap).toMatchObject({ actual: null, target: null });
    expect(readings.total).toMatchObject({ actual: 300, target: 300 });
  });

  it('should average the last 20 seconds, and show nothing when stopped or paused', () => {
    const fix = (step: number) => ({ lat: -23.5 + step * 0.0001, lng: -46.6, accuracyM: 8 });
    let session = startSession('a', 0, workout(FIVE_KM, { kind: 'steady', target: 360 }));
    expect(instantPace(session, 0)).toBeNull();
    // 11.1 m every 4 seconds is about 6:00 per km.
    for (let step = 0; step <= 10; step++) session = addFix(session, fix(step), step * 4000);
    expect(session.recent).toHaveLength(6);
    expect(instantPace(session, 40_000)).toBeCloseTo(360, -1);
    expect(instantPace(session, 56_000)).toBeNull();
    expect(instantPace(pauseSession(session, 40_000), 40_000)).toBeNull();

    // Then twice as fast. The route keeps one zone for each point.
    for (let step = 1; step <= 10; step++) {
      session = addFix(session, fix(10 + step), 40_000 + step * 2000);
    }
    const run = toRun(pauseSession(session, 60_000));
    expect(run.routeZones![0]).toHaveLength(run.route![0].length);
    expect(run.routeZones![0][8]).toBe('on');
    expect(run.routeZones![0].at(-1)).toBe('faster');
  });
});
