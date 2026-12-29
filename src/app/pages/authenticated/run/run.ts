import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { RoutePoint } from '../../../core/runs/run.models';
import { RunTracker } from '../../../core/tracking/run-tracker';
import { ClockPipe, DistancePipe, PacePipe } from '../../../shared/format.pipes';
import { PageHeader } from '../../../shared/page-header/page-header';
import { RouteMap } from '../../../shared/route-map/route-map';

/** Asks for the location, records the run, and shows time, distance, pace, and route. */
@Component({
  selector: 'app-run-page',
  imports: [ClockPipe, DecimalPipe, DistancePipe, PacePipe, PageHeader, RouteMap, RouterLink],
  templateUrl: './run.html',
  styleUrl: './run.css',
})
export class RunPage implements OnDestroy {
  protected readonly tracker = inject(RunTracker);
  private readonly router = inject(Router);

  protected readonly confirming = signal<'finish' | 'discard' | null>(null);
  protected readonly position = computed<RoutePoint | null>(() => {
    const fix = this.tracker.fix();
    return fix && [fix.lat, fix.lng];
  });
  /** Pace over the measured time only. */
  protected readonly measured = computed(() => {
    const session = this.tracker.session();
    return {
      distanceKm: this.tracker.distanceKm(),
      durationSeconds: this.tracker.elapsedSeconds(),
      gapSeconds: (session?.gapMs ?? 0) / 1000,
    };
  });

  protected resume(): void {
    this.confirming.set(null);
    this.tracker.resume();
  }

  /**
   * Product rule: whoever taps "Finalizar" has stopped, so the run pauses at once, before the
   * confirmation. Canceling keeps it paused until the user taps "Retomar".
   */
  protected askToFinish(): void {
    this.tracker.pause();
    this.confirming.set('finish');
  }

  protected async finish(): Promise<void> {
    this.confirming.set(null);
    const id = await this.tracker.finish();
    if (id) await this.router.navigate(['/history', id]);
  }

  protected discard(): void {
    this.confirming.set(null);
    this.tracker.discard();
  }

  /** A run being recorded continues while the user visits other screens. */
  ngOnDestroy(): void {
    this.tracker.leave();
  }
}
