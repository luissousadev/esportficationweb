import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { isValidRun } from '../../../core/progress/progress';
import { RunStore } from '../../../core/runs/run.store';
import {
  comparePace,
  expectedPace,
  formatPace,
  paceOf,
  paceSummary,
  targetOf,
} from '../../../core/workouts/pace';
import { formatMeters, planDetails, workoutName } from '../../../core/workouts/workout';
import { resultText } from '../../../core/workouts/workout-progress';
import { ClockPipe, DistancePipe, DurationPipe, PacePipe } from '../../../shared/format.pipes';
import { PageHeader } from '../../../shared/page-header/page-header';
import { RouteMap } from '../../../shared/route-map/route-map';
import { RunData } from '../../../shared/run-data/run-data';

@Component({
  selector: 'app-run-detail-page',
  imports: [
    ClockPipe,
    DatePipe,
    DistancePipe,
    DurationPipe,
    PacePipe,
    PageHeader,
    RouteMap,
    RunData,
  ],
  templateUrl: './run-detail.html',
  styleUrl: './run-detail.css',
})
export class RunDetailPage {
  private readonly store = inject(RunStore);
  private readonly router = inject(Router);

  protected readonly confirmingRemoval = signal(false);
  protected readonly removalFailed = signal(false);

  protected readonly comparePace = comparePace;
  protected readonly formatPace = formatPace;
  protected readonly paceSummary = paceSummary;
  protected readonly formatMeters = formatMeters;
  protected readonly planDetails = planDetails;
  protected readonly resultText = resultText;
  protected readonly workoutName = workoutName;
  protected readonly round = Math.round;

  /** Route parameter. */
  readonly id = input.required<string>();
  protected readonly run = computed(() => this.store.runs().find((run) => run.id === this.id()));
  /** Runs saved before the paces existed only have the finished goal. */
  private readonly done = computed(() => {
    const result = this.run()?.workout;
    return result?.paceLaps ?? result?.laps ?? [];
  });

  protected readonly total = computed(() => {
    const actual = paceOf(this.done());
    const pace = this.run()?.workout?.workout.pace;
    if (actual === null) return null;
    return { actual, target: pace ? expectedPace(pace, this.done()) : null };
  });

  /** Every planned lap, so that the ones not done also appear. */
  protected readonly laps = computed(() => {
    const workout = this.run()?.workout?.workout;
    if (!workout) return [];
    const { plan, pace } = workout;
    const planned =
      plan.kind === 'intervals'
        ? plan.repetitions
        : pace?.kind === 'varied'
          ? pace.parts.length
          : plan.kind === 'distance'
            ? Math.ceil(plan.distanceM / 1000)
            : 0;
    const done = this.done();
    return Array.from({ length: Math.max(planned, done.length) }, (_, index) => ({
      done: done[index] ?? null,
      actual: done[index] ? paceOf([done[index]]) : null,
      target: pace ? targetOf(pace, index) : null,
    }));
  });

  protected readonly lapName = computed(() => {
    const workout = this.run()?.workout?.workout;
    if (workout?.plan.kind === 'intervals') return 'Tiro';
    return workout?.pace?.kind === 'varied' ? 'Trecho' : 'Km';
  });

  protected readonly counts = computed(() => {
    const run = this.run();
    return !!run && isValidRun(run);
  });

  protected async remove(id: string): Promise<void> {
    const removed = await this.store.remove(id);
    this.removalFailed.set(!removed);
    if (removed) await this.router.navigateByUrl('/history');
  }
}
