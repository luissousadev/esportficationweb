import { Injectable, computed, inject } from '@angular/core';
import { PERIODS, Period } from '../goals/goals';
import { CLOCK } from '../platform/clock';
import { localDate } from '../platform/dates';
import { ProfileService } from '../profile/profile.service';
import { Run } from '../runs/run.models';
import { RunStore } from '../runs/run.store';
import { Workout } from '../workouts/workout';
import { WorkoutService } from '../workouts/workout.service';
import {
  GoalProgress,
  addDays,
  goalProgress,
  periodRange,
  runsBetween,
  startOfWeek,
  summarize,
  summarizeWeek,
} from './progress';

/** A workout planned for today or done today, with its best run of the day. */
export interface TodayWorkout {
  workout: Workout;
  run: Run | null;
}

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly store = inject(RunStore);
  private readonly profile = inject(ProfileService).profile;
  private readonly workouts = inject(WorkoutService).workouts;

  private readonly demoToday = inject(CLOCK)();

  /** Recorded runs use the real date. The demo keeps its fixed one. */
  readonly today = computed(() => (this.store.isRecorded() ? new Date() : this.demoToday));
  readonly weekStart = computed(() => startOfWeek(this.today()));
  readonly lastWeekStart = computed(() => addDays(this.weekStart(), -7));

  readonly week = computed(() => summarizeWeek(this.store.runs(), this.weekStart()));
  readonly lastWeek = computed(() => summarizeWeek(this.store.runs(), this.lastWeekStart()));

  /** Null in each period without a goal. */
  readonly goals = computed<Record<Period, GoalProgress | null>>(() => {
    const goals = this.profile()?.goals;
    const progress = (period: Period) => {
      const goal = goals?.[period];
      const { start, next } = periodRange(period, this.today());
      return goal ? goalProgress(summarize(this.store.runs(), start, next), goal) : null;
    };
    return { day: progress('day'), week: progress('week'), month: progress('month') };
  });
  readonly hasGoals = computed(() => PERIODS.some((period) => this.goals()[period]));

  /** Workouts are real plans of the user, so they never use the fixed date of the demo. */
  readonly todayWorkouts = computed<TodayWorkout[]>(() => {
    const { start, next } = periodRange('day', new Date());
    const today = new Map<string, TodayWorkout>();
    for (const workout of this.workouts()) {
      if (workout.date === localDate(start)) today.set(workout.id, { workout, run: null });
    }
    for (const run of runsBetween(this.store.runs(), start, next)) {
      if (!run.workout) continue;
      const { workout, reached } = run.workout;
      if (reached || !today.get(workout.id)?.run) today.set(workout.id, { workout, run });
    }
    return [...today.values()];
  });
}
