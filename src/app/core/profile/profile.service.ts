import { Injectable, inject, linkedSignal, signal } from '@angular/core';
import { DEMO_USER_ID } from '../auth/auth.mock-data';
import { AuthService } from '../auth/auth.service';
import { readStored, writeStored } from '../platform/storage';

export const RUNNER_TYPES = [
  { value: 'personal-growth', label: 'Superação pessoal', hint: 'Ir além dos meus limites' },
  { value: 'performance', label: 'Desempenho', hint: 'Acompanhar meus tempos e distâncias' },
  { value: 'fun', label: 'Diversão', hint: 'Curtir a corrida com leveza' },
] as const;

export type RunnerType = (typeof RUNNER_TYPES)[number]['value'];

export const MIN_WEEKLY_TARGET = 1;
export const MAX_WEEKLY_TARGET = 7;

export interface RunnerProfile {
  /** Optional. An empty value falls back to the account name. */
  displayName: string;
  runnerType: RunnerType;
  weeklyTarget: number;
  /** False shows the neutral version, without achievements. */
  showAchievements: boolean;
}

export interface GoalDraft {
  displayName: string;
  runnerType: RunnerType | null;
  weeklyTarget: number | null;
}

const DEMO_PROFILE: RunnerProfile = {
  displayName: '',
  runnerType: 'personal-growth',
  weeklyTarget: 3,
  showAchievements: true,
};

/** Saves preferences in this browser only, under the account id. */
@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly auth = inject(AuthService);
  private readonly current = linkedSignal<RunnerProfile | null>(() => {
    const id = this.auth.user()?.id;
    if (!id) return null;
    const stored = readStored(storageKey(id));
    if (isProfile(stored)) return stored;
    return id === DEMO_USER_ID ? DEMO_PROFILE : null;
  });

  readonly profile = this.current.asReadonly();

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
}

function storageKey(userId: string): string {
  return `sportfication.profile.v1.${userId}`;
}

function isProfile(value: unknown): value is RunnerProfile {
  const profile = value as RunnerProfile | null;
  return (
    typeof profile?.displayName === 'string' &&
    RUNNER_TYPES.some((type) => type.value === profile.runnerType) &&
    Number.isInteger(profile.weeklyTarget) &&
    profile.weeklyTarget >= MIN_WEEKLY_TARGET &&
    profile.weeklyTarget <= MAX_WEEKLY_TARGET &&
    typeof profile.showAchievements === 'boolean'
  );
}
