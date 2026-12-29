import { DOCUMENT, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { readStored, removeStored, writeStored } from '../platform/storage';
import { RunStore } from '../runs/run.store';
import { Workout } from '../workouts/workout';
import { LocationError, LocationProvider } from './location.provider';
import { readPaces } from './pace-readings';
import {
  Fix,
  MAX_ACCURACY_M,
  RunSession,
  addFix,
  advanceSession,
  elapsedMs,
  finishSession,
  pauseSession,
  restoreSession,
  resumeSession,
  skipSessionRest,
  startSession,
  toRun,
} from './run-session';

const SAVE_INTERVAL_MS = 5_000;
const SIGNAL_LOST_MS = 15_000;

/**
 * Records a run with the browser GPS. It keeps working while the user visits other screens of
 * the app, but browsers suspend it when the screen is locked or the page is in background.
 * The location is only read after the user asks for it and is never logged or sent.
 */
@Injectable({ providedIn: 'root' })
export class RunTracker {
  private readonly location = inject(LocationProvider);
  private readonly store = inject(RunStore);
  private readonly document = inject(DOCUMENT);
  private readonly auth = inject(AuthService);
  private readonly userId = computed(() => this.auth.user()?.id);
  private readonly current = signal<RunSession | null>(null);
  private readonly lastFix = signal<Fix | null>(null);
  private readonly now = signal(Date.now());
  private lastFixAt = 0;
  private stopWatch: (() => void) | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private wakeLock: WakeLockSentinel | null = null;

  readonly session = this.current.asReadonly();
  readonly fix = this.lastFix.asReadonly();
  readonly watching = signal(false);
  readonly error = signal<LocationError | null>(null);
  /** The page closed during the run, which came back paused. */
  readonly interrupted = signal(false);
  readonly saving = signal(false);
  readonly saveFailed = signal(false);

  readonly elapsedSeconds = computed(() => {
    const session = this.current();
    return session ? Math.floor(elapsedMs(session, this.now()) / 1000) : 0;
  });
  readonly distanceKm = computed(() => (this.current()?.distanceM ?? 0) / 1000);
  /** Null in a free run, which only shows the average pace. */
  readonly paces = computed(() => {
    const session = this.current();
    return session?.workout ? readPaces(session, session.workout, this.now()) : null;
  });
  readonly gpsSignal = computed<'searching' | 'lost' | 'weak' | 'good'>(() => {
    const fix = this.lastFix();
    if (!fix) return 'searching';
    if (this.now() - this.lastFixAt > SIGNAL_LOST_MS) return 'lost';
    return fix.accuracyM > MAX_ACCURACY_M ? 'weak' : 'good';
  });

  constructor() {
    effect(() => {
      const userId = this.userId();
      untracked(() => this.restore(userId));
    });
    this.document.addEventListener('visibilitychange', () => {
      if (this.current()?.status !== 'running') return;
      if (this.document.visibilityState === 'hidden') this.persist();
      else void this.keepScreenOn();
    });
    this.document.defaultView?.addEventListener('pagehide', () => {
      if (this.current()?.status === 'running') this.persist();
    });
  }

  /** Starts reading the location. The browser asks for permission here. */
  locate(): void {
    this.stopLocating();
    this.error.set(null);
    this.watching.set(true);
    this.now.set(Date.now());
    this.timer = setInterval(() => this.tick(), 1000);
    const stop = this.location.watch(
      (fix) => this.onFix(fix),
      (error) => this.onError(error),
    );
    // The provider may have failed before returning.
    if (this.watching()) this.stopWatch = stop;
    else stop();
  }

  /** Stops reading the location, unless a run is being recorded. */
  leave(): void {
    if (this.current()?.status !== 'running') this.stopLocating();
  }

  start(workout: Workout | null = null): void {
    if (this.current() || !this.watching()) return;
    const now = Date.now();
    const fix = this.lastFix();
    const session = startSession(crypto.randomUUID(), now, workout);
    const isRecent = now - this.lastFixAt < SIGNAL_LOST_MS;
    this.update(fix && isRecent ? addFix(session, fix, now) : session);
    void this.keepScreenOn();
  }

  pause(): void {
    this.change((session, now) => pauseSession(session, now));
    this.stopLocating();
  }

  resume(): void {
    if (this.current()?.status !== 'paused') return;
    this.interrupted.set(false);
    this.locate();
    if (!this.watching()) return;
    this.change((session, now) => resumeSession(session, now));
    void this.keepScreenOn();
  }

  skipRest(): void {
    this.change((session, now) => skipSessionRest(session, now));
  }

  /** Saves the run once, even with repeated clicks. Returns its id, or null if it was not saved. */
  async finish(): Promise<string | null> {
    const userId = this.userId();
    if (!userId || !this.current() || this.saving()) return null;
    this.change((session, now) => finishSession(session, now));
    this.stopLocating();
    this.saving.set(true);
    const run = toRun(this.current()!);
    const saved = await this.store.save(userId, run);
    this.saving.set(false);
    if (this.current()?.id !== run.id) return null;
    this.saveFailed.set(!saved);
    if (!saved) return null;
    this.clear();
    return run.id;
  }

  discard(): void {
    this.stopLocating();
    this.clear();
  }

  private onFix(fix: Fix): void {
    this.lastFixAt = Date.now();
    this.now.set(this.lastFixAt);
    this.lastFix.set(fix);
    this.error.set(null);
    const session = this.current();
    if (session?.status !== 'running') return;
    this.follow(addFix(session, fix, this.lastFixAt));
  }

  private onError(error: LocationError): void {
    this.error.set(error);
    // A temporary failure keeps the search going. The others need an action from the user.
    if (error === 'unavailable') return;
    this.change((session, now) => pauseSession(session, now));
    this.stopLocating();
  }

  private tick(): void {
    this.now.set(Date.now());
    const session = this.current();
    if (session?.status !== 'running') return;
    this.follow(advanceSession(session, this.now()));
    if (this.now() - session.savedAt >= SAVE_INTERVAL_MS) this.persist();
  }

  /** Keeps the new state and vibrates when the workout changes step, where it is supported. */
  private follow(session: RunSession): void {
    const before = this.current()?.workout;
    this.current.set(session);
    const after = session.workout;
    if (!after || !before) return;
    if (after.phase === before.phase && after.laps.length === before.laps.length) return;
    this.persist();
    navigator.vibrate?.(after.phase === 'done' ? [300, 150, 300, 150, 300] : [300, 150, 300]);
  }

  private change(action: (session: RunSession, now: number) => RunSession): void {
    const session = this.current();
    if (session) this.update(action(session, Date.now()));
  }

  private update(session: RunSession): void {
    this.now.set(Date.now());
    this.current.set(session);
    this.persist();
  }

  private persist(): void {
    const session = this.current();
    const userId = this.userId();
    if (!session || !userId) return;
    const saved = { ...session, savedAt: Date.now() };
    this.current.set(saved);
    writeStored(storageKey(userId), saved);
  }

  private clear(): void {
    const userId = this.userId();
    if (userId) removeStored(storageKey(userId));
    this.current.set(null);
    this.interrupted.set(false);
    this.saveFailed.set(false);
  }

  private restore(userId: string | undefined): void {
    this.stopLocating();
    const stored = userId ? readStored(storageKey(userId)) : null;
    const session = restoreSession(stored);
    this.current.set(session);
    this.error.set(null);
    this.interrupted.set((stored as RunSession | null)?.status === 'running' && !!session);
    this.saveFailed.set(session?.status === 'finished');
  }

  private stopLocating(): void {
    this.stopWatch?.();
    this.stopWatch = null;
    clearInterval(this.timer);
    this.watching.set(false);
    this.lastFix.set(null);
    void this.wakeLock?.release().catch(() => undefined);
    this.wakeLock = null;
  }

  /** Best effort: without it the phone may lock the screen and suspend the capture. */
  private async keepScreenOn(): Promise<void> {
    try {
      const lock = await navigator.wakeLock?.request('screen');
      if (this.current()?.status === 'running') this.wakeLock = lock ?? null;
      else await lock?.release();
    } catch {
      // Not supported or refused, such as in low battery mode.
    }
  }
}

function storageKey(userId: string): string {
  return `sportfication.run-session.v1.${userId}`;
}
