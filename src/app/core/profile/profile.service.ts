import { Injectable, inject, linkedSignal, signal } from '@angular/core';
import { DEMO_USER_ID, DEMO_WEEKLY_TARGET } from '../auth/auth.mock-data';
import { AuthService } from '../auth/auth.service';
import { readStored, writeStored } from '../platform/storage';
import { QUESTIONS, RunnerAnswers, isAnswered } from './runner-questions';

export const MIN_WEEKLY_TARGET = 1;
export const MAX_WEEKLY_TARGET = 7;

export interface RunnerProfile extends RunnerAnswers {
  /** Optional. An empty value falls back to the account name. */
  displayName: string;
  /** Null until the runner sets a goal. The answers never change it. */
  weeklyTarget: number | null;
  /** False shows the neutral version, without achievements. */
  showAchievements: boolean;
}

export interface GoalDraft {
  displayName: string;
  weeklyTarget: number | null;
}

/** Saves preferences in this browser only, under the account id. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly auth = inject(AuthService);
  private readonly current = linkedSignal<RunnerProfile | null>(() => {
    const id = this.auth.user()?.id;
    const stored = id ? readStored(storageKey(id)) : null;
    return isProfile(stored) ? stored : null;
  });

  /** Null until the runner finishes the onboarding questions. */
  readonly profile = this.current.asReadonly();

  /** Onboarding answers in progress. They only become the profile at the end. */
  readonly answers = linkedSignal<Partial<RunnerAnswers>>(() => {
    this.auth.user(); // Another account never inherits unfinished answers.
    return this.current() ?? {};
  });

  /** Unsaved goal form, kept while the user visits other screens. */
  readonly draft = linkedSignal<string | undefined, GoalDraft | null>({
    source: () => this.auth.user()?.id,
    computation: () => null,
  });

  /** True when the last change could not be saved and will be lost on reload. */
  readonly saveFailed = signal(false);

  save(profile: RunnerProfile): void {
    const id = this.auth.user()?.id;
    if (!id) return;
    this.current.set(profile);
    this.saveFailed.set(!writeStored(storageKey(id), profile));
  }

  finishOnboarding(): void {
    const { comfortDistance, weeklyFrequency, objective } = this.answers();
    if (!comfortDistance || !weeklyFrequency || !objective) return;
    const profile = this.current();
    const firstTarget = this.auth.user()?.id === DEMO_USER_ID ? DEMO_WEEKLY_TARGET : null;
    this.save({
      displayName: profile?.displayName ?? '',
      weeklyTarget: profile ? profile.weeklyTarget : firstTarget,
      showAchievements: profile?.showAchievements ?? true,
      comfortDistance,
      weeklyFrequency,
      objective,
    });
  }
}

function storageKey(userId: string): string {
  return `sportfication.profile.v2.${userId}`;
}

function isProfile(value: unknown): value is RunnerProfile {
  const profile = value as RunnerProfile | null;
  return (
    typeof profile?.displayName === 'string' &&
    QUESTIONS.every((question) => isAnswered(question, profile)) &&
    isTarget(profile.weeklyTarget) &&
    typeof profile.showAchievements === 'boolean'
  );
}

function isTarget(value: number | null): boolean {
  return (
    value === null ||
    (Number.isInteger(value) && value >= MIN_WEEKLY_TARGET && value <= MAX_WEEKLY_TARGET)
  );
}
