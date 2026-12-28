import { RoutePoint, Run } from '../runs/run.models';

/*
 * PROVISIONAL LIMITS, to be calibrated on real devices (US12):
 * they decide which GPS readings are good enough to count as distance.
 */
export const MAX_ACCURACY_M = 35;
/** Smaller moves are treated as GPS noise. */
export const MIN_STEP_M = 5;
/** About 43 km/h. Faster jumps are GPS errors. */
export const MAX_SPEED_MPS = 12;
/** After this time without a good reading, the stretch is not measured. */
export const GAP_MS = 30_000;

export interface Fix {
  lat: number;
  lng: number;
  accuracyM: number;
}

/** A run being recorded. All times are epoch milliseconds. */
export interface RunSession {
  /** Also the id of the saved run, so that finishing twice never duplicates it. */
  id: string;
  /** Local date and time, ISO 8601 without offset. */
  startedAt: string;
  status: 'running' | 'paused' | 'finished';
  /** Time already closed by pauses. Pauses do not count. */
  activeMs: number;
  runningSince: number | null;
  distanceM: number;
  /** Part of the active time without a good GPS reading. */
  gapMs: number;
  lastFixAt: number | null;
  anchor: { point: RoutePoint; at: number } | null;
  /** A pause or a GPS gap starts a new segment, so no line is drawn over it. */
  segments: RoutePoint[][];
  savedAt: number;
}

export function startSession(id: string, now: number): RunSession {
  return {
    id,
    startedAt: localIso(new Date(now)),
    status: 'running',
    activeMs: 0,
    runningSince: now,
    distanceM: 0,
    gapMs: 0,
    lastFixAt: now,
    anchor: null,
    segments: [],
    savedAt: now,
  };
}

export function pauseSession(session: RunSession, now: number): RunSession {
  if (session.status !== 'running') return session;
  return {
    ...session,
    status: 'paused',
    activeMs: elapsedMs(session, now),
    gapMs: session.gapMs + gapUntil(session, now),
    runningSince: null,
    lastFixAt: null,
    anchor: null,
  };
}

export function resumeSession(session: RunSession, now: number): RunSession {
  if (session.status !== 'paused') return session;
  return { ...session, status: 'running', runningSince: now, lastFixAt: now };
}

export function finishSession(session: RunSession, now: number): RunSession {
  return { ...pauseSession(session, now), status: 'finished' };
}

/** Adds a GPS reading. Weak readings, noise, and impossible jumps never become distance. */
export function addFix(session: RunSession, fix: Fix, now: number): RunSession {
  if (session.status !== 'running' || fix.accuracyM > MAX_ACCURACY_M) return session;
  const gap = gapUntil(session, now);
  const next = { ...session, lastFixAt: now, gapMs: session.gapMs + gap };
  const point: RoutePoint = [round(fix.lat), round(fix.lng)];
  const anchor = gap ? null : session.anchor;
  if (!anchor) {
    return { ...next, anchor: { point, at: now }, segments: [...session.segments, [point]] };
  }
  const step = distanceM(anchor.point, point);
  if (step < Math.max(MIN_STEP_M, fix.accuracyM / 2)) return next;
  if (step / ((now - anchor.at) / 1000) > MAX_SPEED_MPS) return next;
  return {
    ...next,
    anchor: { point, at: now },
    distanceM: session.distanceM + step,
    segments: [...session.segments.slice(0, -1), [...session.segments.at(-1)!, point]],
  };
}

export function elapsedMs(session: RunSession, now: number): number {
  const open = session.runningSince === null ? 0 : Math.max(0, now - session.runningSince);
  return session.activeMs + open;
}

/** Without a measured distance the run is saved as incomplete. Distance is never made up. */
export function toRun(session: RunSession): Run {
  const measured = session.distanceM > 0;
  return {
    id: session.id,
    startedAt: session.startedAt,
    durationSeconds: Math.round(session.activeMs / 1000),
    distanceKm: measured ? Math.round(session.distanceM) / 1000 : null,
    status: measured ? 'completed' : 'incomplete',
    source: 'gps',
    gapSeconds: Math.round(session.gapMs / 1000),
    route: session.segments.filter((segment) => segment.length > 1),
  };
}

/** A run open when the page closed returns paused, with the time up to the last save. */
export function restoreSession(value: unknown): RunSession | null {
  const session = value as RunSession | null;
  const isValid =
    typeof session?.id === 'string' &&
    typeof session.startedAt === 'string' &&
    ['running', 'paused', 'finished'].includes(session.status) &&
    [session.activeMs, session.distanceM, session.gapMs, session.savedAt].every(Number.isFinite) &&
    Array.isArray(session.segments);
  return isValid ? pauseSession(session, session.savedAt) : null;
}

/** Great-circle distance in meters. */
export function distanceM([lat1, lng1]: RoutePoint, [lat2, lng2]: RoutePoint): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

function gapUntil(session: RunSession, now: number): number {
  const silence = now - (session.lastFixAt ?? now);
  return silence > GAP_MS ? silence : 0;
}

/** Five decimals are about one meter. */
function round(degrees: number): number {
  return Math.round(degrees * 1e5) / 1e5;
}

function localIso(date: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}` +
    `T${two(date.getHours())}:${two(date.getMinutes())}:${two(date.getSeconds())}`
  );
}
