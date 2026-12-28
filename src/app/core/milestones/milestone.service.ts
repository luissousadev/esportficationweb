import { Injectable, computed, effect, inject, linkedSignal, untracked } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { GameProfileService } from '../game-profile/game-profile.service';
import { readStored, writeStored } from '../platform/storage';
import { ProfileService } from '../profile/profile.service';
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
  private readonly userId = computed(() => this.auth.user()?.id);

  private readonly earned = linkedSignal(() => {
    const id = this.userId();
    return !!id && readStored(storageKey(id)) === true;
  });
  private readonly pendingCelebration = linkedSignal({
    source: this.userId,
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
      const id = this.userId();
      if (!id || !this.isActive() || !this.progress.goal()?.reached) return;
      untracked(() => {
        if (this.earned()) return;
        writeStored(storageKey(id), true);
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
