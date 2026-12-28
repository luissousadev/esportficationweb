import { DEMO_RUNS, THIRD_COMPLETED_RUN } from '../runs/run.fixtures';
import { Run } from '../runs/run.models';
import { goalProgress, isValidRun, runsInWeek, startOfWeek, summarizeWeek } from './progress';

const monday = new Date(2026, 11, 21);
const runAt = (startedAt: string): Run => ({ ...DEMO_RUNS[0], id: startedAt, startedAt });

describe('Weekly progress', () => {
  it('should start the week on Monday', () => {
    expect(startOfWeek(new Date(2026, 11, 21, 0, 0))).toEqual(monday);
    expect(startOfWeek(new Date(2026, 11, 27, 23, 59))).toEqual(monday);
    expect(startOfWeek(new Date(2026, 11, 28))).toEqual(new Date(2026, 11, 28));
  });

  it('should include only runs from Monday to Sunday', () => {
    const inside = [runAt('2026-12-21T00:00:00'), runAt('2026-12-27T23:59:59')];
    const outside = [runAt('2026-12-20T23:59:59'), runAt('2026-12-28T00:00:00')];
    expect(runsInWeek([...inside, ...outside], monday)).toEqual(inside);
  });

  it('should total the demo scenario without the run that was not completed', () => {
    expect(summarizeWeek(DEMO_RUNS, monday)).toMatchObject({
      completed: 2,
      excluded: 1,
      distanceKm: 13,
      longestKm: 8,
      durationSeconds: 4386,
    });
  });

  it('should not turn missing values into zero', () => {
    expect(summarizeWeek([], monday)).toMatchObject({
      completed: 0,
      distanceKm: null,
      durationSeconds: null,
    });
    expect(isValidRun({ ...DEMO_RUNS[0], distanceKm: null })).toBe(false);
  });

  it.each([
    [0, 3, 0, 3, false],
    [2, 3, 67, 1, false],
    [3, 3, 100, 0, true],
    [4, 3, 100, 0, true],
  ])(
    'should compare %i runs with a goal of %i',
    (completed, target, percent, remaining, reached) => {
      expect(goalProgress(completed, target)).toEqual({
        completed,
        target,
        percent,
        remaining,
        reached,
      });
    },
  );

  it('should reach the goal with the third completed run', () => {
    expect(summarizeWeek([...DEMO_RUNS, THIRD_COMPLETED_RUN], monday).completed).toBe(3);
  });
});
