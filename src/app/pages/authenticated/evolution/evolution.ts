import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MilestoneService } from '../../../core/milestones/milestone.service';
import { addDays, isValidRun, runsInWeek } from '../../../core/progress/progress';
import { ProgressService } from '../../../core/progress/progress.service';
import { RunStore } from '../../../core/runs/run.store';
import { DistancePipe, DurationPipe } from '../../../shared/format.pipes';
import { PageHeader } from '../../../shared/page-header/page-header';
import { RunData } from '../../../shared/run-data/run-data';

@Component({
  selector: 'app-evolution-page',
  imports: [DatePipe, DistancePipe, DurationPipe, PageHeader, RouterLink, RunData],
  templateUrl: './evolution.html',
  styleUrl: './evolution.css',
})
export class EvolutionPage {
  private readonly store = inject(RunStore);
  protected readonly progress = inject(ProgressService);
  protected readonly milestone = inject(MilestoneService);

  protected readonly days = computed(() =>
    Array.from({ length: 7 }, (_, index) => {
      const date = addDays(this.progress.weekStart(), index);
      const runs = runsInWeek(this.store.runs(), this.progress.weekStart()).filter(
        (run) => new Date(run.startedAt).getDate() === date.getDate(),
      );
      const state = runs.some(isValidRun) ? 'completed' : runs.length ? 'incomplete' : 'none';
      return { date, state };
    }),
  );
}
