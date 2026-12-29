import { Injectable, computed, effect, inject, linkedSignal, untracked } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { GameProfileService } from '../game-profile/game-profile.service';
import { readStored, writeStored } from '../platform/storage';
import { ProfileService } from '../profile/profile.service';
import { RunStore } from '../runs/run.store';
import { ProgressService } from '../progress/progress.service';

/**
 * Milestone rule v1, pending approval by the Product Owner:
 * the first week in which the weekly goal is reached. It is earned once per account.
 */
export const MILESTONE_RULE_VERSION = 1;

@Injectable({ providedIn: 'root' })
export class MilestoneService {
  private readonly progress = inject(ProgressService);
  private readonly profile = inject(ProfileService).profile;
  private readonly isProfileComplete = inject(GameProfileService).isComplete;
  private readonly auth = inject(AuthService);
  private readonly isRecorded = inject(RunStore).isRecorded;
  /** Fictional runs never earn the milestone of the recorded ones. */
  private readonly key = computed(() => {
    const id = this.auth.user()?.id;
    return id ? storageKey(id) + (this.isRecorded() ? '.gps' : '') : null;
  });

  private readonly earned = linkedSignal(() => {
    const key = this.key();
    return !!key && readStored(key) === true;
  });
  private readonly pendingCelebration = linkedSignal({
    source: this.key,
    computation: () => false,
  });

  readonly enabled = computed(() => this.profile()?.showAchievements ?? false);
  /** The game only runs after the runner completes the required profile data. */
  readonly isActive = computed(() => this.enabled() && this.isProfileComplete());
  readonly needsProfile = computed(() => this.enabled() && !this.isProfileComplete());
  readonly isEarned = this.earned.asReadonly();
  readonly celebrating = computed(() => this.isActive() && this.pendingCelebration());

  constructor() {
    effect(() => {
      const key = this.key();
      if (!key || !this.isActive() || !this.progress.goals().week?.reached) return;
      untracked(() => {
        if (this.earned()) return;
        writeStored(key, true);
        this.earned.set(true);
        this.pendingCelebration.set(true);
      });
    });
  }

  finishCelebration(): void {
    this.pendingCelebration.set(false);
  }
}

function storageKey(userId: string): string {
  return `sportfication.first-goal-week.v${MILESTONE_RULE_VERSION}.${userId}`;
}
