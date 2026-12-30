import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { DEMO_GOALS } from '../auth/auth.mock-data';
import { AuthService } from '../auth/auth.service';
import { GoalUnit, Goals, NO_GOALS, Period, isGoals } from '../goals/goals';
import { readStored, writeStored } from '../platform/storage';
import { QUESTIONS, RunnerAnswers, isAnswered } from './runner-questions';

export interface RunnerProfile extends RunnerAnswers {
  /** Optional. An empty value falls back to the account name. */
  displayName: string;
  /** Null in each period without a goal. The answers never change them. */
  goals: Goals;
  /** False shows the neutral version, without achievements. */
  showAchievements: boolean;
}

const DEMO_PROFILE: RunnerProfile = {
  displayName: '',
  comfortDistance: '5-to-10',
  weeklyFrequency: 3,
  objective: 'distance',
  goals: DEMO_GOALS,
  showAchievements: true,
};

/** Goal form as typed. An empty unit means no goal. */
export interface GoalDraft extends Record<Period, { unit: GoalUnit | ''; target: string }> {
  displayName: string;
}

/** Saves preferences in this browser only, under the account id. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly auth = inject(AuthService);
  private readonly current = linkedSignal<RunnerProfile | null>(() => {
    const id = this.auth.user()?.id;
    const stored = id ? readStored(storageKey(id)) : null;
    const profile = withGoals(stored);
    return isProfile(profile) ? profile : null;
  });

  /** Null until the runner finishes the onboarding questions. */
  readonly profile = this.current.asReadonly();

  /** First screen after the login. */
  readonly startUrl = computed(() => (this.current() ? '/home' : '/onboarding/1'));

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

  /** The demo account opens ready to explore, without the questions. */
  openDemo(): void {
    this.auth.enterDemo();
    if (!this.current()) this.save(DEMO_PROFILE);
  }

  finishOnboarding(): void {
    const { comfortDistance, weeklyFrequency, objective } = this.answers();
    if (!comfortDistance || !weeklyFrequency || !objective) return;
    const profile = this.current();
    this.save({
      displayName: profile?.displayName ?? '',
      goals: profile?.goals ?? NO_GOALS,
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
    isGoals(profile.goals) &&
    typeof profile.showAchievements === 'boolean'
  );
}

/** Profiles saved before the other periods had only a number of runs per week. */
function withGoals(value: unknown): unknown {
  if (typeof value !== 'object' || !value || !('weeklyTarget' in value)) return value;
  const { weeklyTarget: target, ...profile } = value;
  const week = target === null ? null : { unit: 'runs', target };
  return { goals: { ...NO_GOALS, week }, ...profile };
}
