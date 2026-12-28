import { Injectable, computed, inject } from '@angular/core';
import { CLOCK } from '../platform/clock';
import { ProfileService } from '../profile/profile.service';
import { RunStore } from '../runs/run.store';
import { addDays, goalProgress, startOfWeek, summarizeWeek } from './progress';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly store = inject(RunStore);
  private readonly profile = inject(ProfileService).profile;

  readonly today = inject(CLOCK)();
  readonly weekStart = startOfWeek(this.today);
  readonly lastWeekStart = addDays(this.weekStart, -7);

  readonly week = computed(() => summarizeWeek(this.store.runs(), this.weekStart));
  readonly lastWeek = computed(() => summarizeWeek(this.store.runs(), this.lastWeekStart));

  /** Null until the user sets a goal. */
  readonly goal = computed(() => {
    const profile = this.profile();
    return profile ? goalProgress(this.week().completed, profile.weeklyTarget) : null;
  });
}
