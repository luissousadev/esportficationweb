import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { CLOCK } from '../platform/clock';
import { readStored, removeStored, writeStored } from '../platform/storage';
import { GameProfile, ageOn, isGameProfile } from './game-profile';

export interface GameProfileDraft {
  birthDate: string;
  weight: string;
  height: string;
  hasConditions: boolean | null;
  conditions: string;
}

@Injectable({ providedIn: 'root' })
export class GameProfileService {
  private readonly auth = inject(AuthService);
  private readonly today = inject(CLOCK)();
  private readonly userId = computed(() => this.auth.user()?.id);
  private readonly current = linkedSignal<GameProfile | null>(() => {
    const id = this.userId();
    const stored = id ? readStored(storageKey(id)) : null;
    return isGameProfile(stored, this.today) ? stored : null;
  });

  readonly profile = this.current.asReadonly();
  readonly isComplete = computed(() => this.current() !== null);
  readonly age = computed(() => {
    const profile = this.current();
    return profile ? ageOn(profile.birthDate, this.today) : null;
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
