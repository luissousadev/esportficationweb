import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { DEMO_USER_ID } from '../auth/auth.mock-data';
import { AuthService } from '../auth/auth.service';
import { CLOCK } from '../platform/clock';
import { readStored, removeStored, writeStored } from '../platform/storage';
import { GameProfile, ageOn, isGameProfile } from './game-profile';

export interface GameProfileDraft {
  birthDate: string;
  country: string;
  gender: string;
  weight: string;
  height: string;
  hasConditions: boolean | null;
  conditions: string;
}

@Injectable({ providedIn: 'root' })
export class GameProfileService {
  private readonly auth = inject(AuthService);
  private readonly demoToday = inject(CLOCK)();
  private readonly userId = computed(() => this.auth.user()?.id);
  /** Only the demo account uses the fixed date. */
  readonly today = computed(() => (this.userId() === DEMO_USER_ID ? this.demoToday : new Date()));
  /** May be incomplete, when it was saved before a new required field existed. */
  private readonly current = linkedSignal<Partial<GameProfile> | null>(() => {
    const id = this.userId();
    const stored = id ? readStored(storageKey(id)) : null;
    return stored && typeof stored === 'object' ? stored : null;
  });

  readonly saved = this.current.asReadonly();
  readonly profile = computed(() => {
    const saved = this.current();
    return isGameProfile(saved, this.today()) ? saved : null;
  });
  readonly isComplete = computed(() => this.profile() !== null);
  readonly age = computed(() => {
    const profile = this.profile();
    return profile ? ageOn(profile.birthDate, this.today()) : null;
  });

  /** Unsaved form, kept in memory only while the user visits other screens. */
  readonly draft = linkedSignal<string | undefined, GameProfileDraft | null>({
    source: this.userId,
    computation: () => null,
  });

  /** True when the last change could not reach the browser storage. */
  readonly storageFailed = signal(false);

  save(profile: GameProfile): void {
    const id = this.userId();
    if (!id) return;
    this.current.set(profile);
    this.storageFailed.set(!writeStored(storageKey(id), profile));
  }

  remove(): void {
    const id = this.userId();
    if (!id) return;
    this.current.set(null);
    this.draft.set(null);
    this.storageFailed.set(!removeStored(storageKey(id)));
  }
}

function storageKey(userId: string): string {
  return `sportfication.game-profile.v1.${userId}`;
}
