import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { isValidRun } from '../../../core/progress/progress';
import { RunStore } from '../../../core/runs/run.store';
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

  protected readonly formatMeters = formatMeters;
  protected readonly planDetails = planDetails;
  protected readonly resultText = resultText;
  protected readonly workoutName = workoutName;
  protected readonly round = Math.round;

  /** Route parameter. */
  readonly id = input.required<string>();
  protected readonly run = computed(() => this.store.runs().find((run) => run.id === this.id()));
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
