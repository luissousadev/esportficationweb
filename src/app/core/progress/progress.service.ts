import { Injectable, computed, inject } from '@angular/core';
import { CLOCK } from '../platform/clock';
import { ProfileService } from '../profile/profile.service';
import { RunStore } from '../runs/run.store';
import { addDays, goalProgress, startOfWeek, summarizeWeek } from './progress';

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly store = inject(RunStore);
  private readonly profile = inject(ProfileService).profile;

  private readonly demoToday = inject(CLOCK)();

  /** Recorded runs use the real date. The demo keeps its fixed one. */
  readonly today = computed(() => (this.store.isRecorded() ? new Date() : this.demoToday));
  readonly weekStart = computed(() => startOfWeek(this.today()));
  readonly lastWeekStart = computed(() => addDays(this.weekStart(), -7));

  readonly week = computed(() => summarizeWeek(this.store.runs(), this.weekStart()));
  readonly lastWeek = computed(() => summarizeWeek(this.store.runs(), this.lastWeekStart()));

  /** Null until the user sets a goal. */
  readonly goal = computed(() => {
    const target = this.profile()?.weeklyTarget;
    return target ? goalProgress(this.week().completed, target) : null;
  });
}
