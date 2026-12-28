import {
  RunSession,
  addFix,
  distanceM,
  elapsedMs,
  finishSession,
  pauseSession,
  restoreSession,
  resumeSession,
  startSession,
  toRun,
} from './run-session';

const START = new Date(2026, 11, 28, 7, 5, 9).getTime();
/** About 11.1 m of latitude. */
const STEP = 0.0001;
const fix = (steps: number, accuracyM = 8) => ({
  lat: -23.5 + steps * STEP,
  lng: -46.6,
  accuracyM,
});
const at = (seconds: number) => START + seconds * 1000;

/** One good reading every 4 seconds, 11.1 m apart. */
function run(session: RunSession, from: number, to: number, startSecond: number): RunSession {
  let next = session;
  for (let step = from; step <= to; step++) {
    next = addFix(next, fix(step), at(startSecond + (step - from) * 4));
  }
  return next;
}

describe('Run session', () => {
  it('should measure distance on the Earth surface', () => {
    expect(distanceM([0, 0], [0, 1])).toBeCloseTo(111_195, -1);
    expect(distanceM([-23.5, -46.6], [-23.5, -46.6])).toBe(0);
  });

  it('should add distance and time, and save them once as a completed run', () => {
    const session = finishSession(run(startSession('a', START), 0, 10, 0), at(40));
    const result = toRun(session);
    expect(result).toMatchObject({
      id: 'a',
      startedAt: '2026-12-28T07:05:09',
      durationSeconds: 40,
      status: 'completed',
      source: 'gps',
      gapSeconds: 0,
    });
    expect(result.distanceKm).toBeCloseTo(0.111, 3);
    expect(result.route).toHaveLength(1);
    expect(result.route![0]).toHaveLength(11);
  });

  it('should not count the pause as time or distance', () => {
    let session = run(startSession('a', START), 0, 5, 0);
    const before = session.distanceM;
    session = pauseSession(session, at(20));
    expect(addFix(session, fix(50), at(60))).toBe(session);
    expect(elapsedMs(session, at(600))).toBe(20_000);
    session = resumeSession(session, at(600));
    // The user moved during the pause: the first reading only starts a new segment.
    session = run(session, 50, 55, 600);
    expect(session.distanceM).toBeCloseTo(before * 2, 1);
    expect(session.segments).toHaveLength(2);
    expect(elapsedMs(session, at(620))).toBe(40_000);
    expect(session.gapMs).toBe(0);
  });

  it('should ignore weak readings, noise, and impossible jumps', () => {
    let session = run(startSession('a', START), 0, 1, 0);
    const before = session.distanceM;
    session = addFix(session, fix(3, 80), at(8));
    session = addFix(session, { ...fix(1), lng: -46.60002 }, at(12));
    session = addFix(session, fix(500), at(16));
    expect(session.distanceM).toBe(before);
    expect(addFix(session, fix(2), at(20)).distanceM).toBeGreaterThan(before);
  });

  it('should not invent the distance of a stretch without signal', () => {
    let session = run(startSession('a', START), 0, 2, 0);
    const before = session.distanceM;
    session = addFix(session, fix(30), at(128));
    expect(session.distanceM).toBe(before);
    expect(session.gapMs).toBe(120_000);
    expect(session.segments).toHaveLength(2);
    session = finishSession(session, at(188));
    expect(toRun(session)).toMatchObject({ durationSeconds: 188, gapSeconds: 180 });
  });

  it('should save a run without GPS as incomplete and without distance', () => {
    const result = toRun(finishSession(startSession('a', START), at(90)));
    expect(result).toMatchObject({ distanceKm: null, status: 'incomplete', durationSeconds: 90 });
  });

  it('should restore an interrupted run as paused, up to the last save', () => {
    const session = { ...run(startSession('a', START), 0, 5, 0), savedAt: at(22) };
    const restored = restoreSession(JSON.parse(JSON.stringify(session)));
    expect(restored).toMatchObject({ id: 'a', status: 'paused', activeMs: 22_000 });
    expect(restored!.distanceM).toBe(session.distanceM);
    expect(restoreSession(null)).toBeNull();
    expect(restoreSession({ id: 'a' })).toBeNull();
  });
});
