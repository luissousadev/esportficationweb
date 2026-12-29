import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { runsInWeek } from '../../../core/progress/progress';
import { ProgressService } from '../../../core/progress/progress.service';
import { RunStore, StatusFilter, WeekFilter } from '../../../core/runs/run.store';
import { WorkoutResult } from '../../../core/workouts/workout-progress';
import { expectedPace, formatPace, paceOf } from '../../../core/workouts/pace';
import { workoutName } from '../../../core/workouts/workout';
import { DistancePipe, DurationPipe } from '../../../shared/format.pipes';
import { PageHeader } from '../../../shared/page-header/page-header';
import { RunData } from '../../../shared/run-data/run-data';

@Component({
  selector: 'app-history-page',
  imports: [DatePipe, DistancePipe, DurationPipe, PageHeader, RouterLink, RunData],
  templateUrl: './history.html',
  styleUrl: './history.css',
})
export class HistoryPage {
  private readonly progress = inject(ProgressService);
  protected readonly store = inject(RunStore);
  protected readonly workoutName = workoutName;

  protected readonly runs = computed(() => {
    const week = this.store.weekFilter();
    const status = this.store.statusFilter();
    const runs = this.store.runs();
    const inPeriod =
      week === 'all'
        ? runs
        : runsInWeek(
            runs,
            week === 'this-week' ? this.progress.weekStart() : this.progress.lastWeekStart(),
          );
    return inPeriod.filter((run) => status === 'all' || run.status === status);
  });

  /** Such as "5:32, alvo 5:30". Only for workouts with a set pace. */
  protected paceText({ workout, paceLaps = [] }: WorkoutResult): string | null {
    const actual = paceOf(paceLaps);
    if (!workout.pace) return null;
    const target = `alvo ${formatPace(expectedPace(workout.pace, paceLaps))}`;
    return `${actual === null ? 'não medido' : formatPace(actual)}, ${target}`;
  }

  protected setWeek(value: string): void {
    this.store.weekFilter.set(value as WeekFilter);
  }

  protected setStatus(value: string): void {
    this.store.statusFilter.set(value as StatusFilter);
  }

  protected clearFilters(): void {
    this.store.weekFilter.set('all');
    this.store.statusFilter.set('all');
  }
}
