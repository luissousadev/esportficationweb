import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { isValidRun } from '../../../core/progress/progress';
import { RunStore } from '../../../core/runs/run.store';
import { DistancePipe, DurationPipe, PacePipe } from '../../../shared/format.pipes';
import { PageHeader } from '../../../shared/page-header/page-header';
import { RunData } from '../../../shared/run-data/run-data';

@Component({
  selector: 'app-run-detail-page',
  imports: [DatePipe, DistancePipe, DurationPipe, PacePipe, PageHeader, RunData],
  templateUrl: './run-detail.html',
})
export class RunDetailPage {
  private readonly store = inject(RunStore);

  /** Route parameter. */
  readonly id = input.required<string>();
  protected readonly run = computed(() => this.store.runs().find((run) => run.id === this.id()));
  protected readonly counts = computed(() => {
    const run = this.run();
    return !!run && isValidRun(run);
  });
}
