import { Component, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { RoutePoint } from '../../../core/runs/run.models';
import { RunTracker } from '../../../core/tracking/run-tracker';
import { formatPace, paceSummary, targetOf } from '../../../core/workouts/pace';
import {
  formatMeters,
  needsPaceReview,
  planDetails,
  workoutName,
} from '../../../core/workouts/workout';
import { currentLap, resultText, toResult } from '../../../core/workouts/workout-progress';
import { WorkoutService } from '../../../core/workouts/workout.service';
import { ClockPipe, DistancePipe, PacePipe } from '../../../shared/format.pipes';
import { PageHeader } from '../../../shared/page-header/page-header';
import { PaceReadingsView } from '../../../shared/pace-readings/pace-readings';
import { RouteMap } from '../../../shared/route-map/route-map';

/** Asks for the location, records the run, and shows time, distance, pace, and route. */
@Component({
  selector: 'app-run-page',
  imports: [
    ClockPipe,
    DecimalPipe,
    DistancePipe,
    NgTemplateOutlet,
    PacePipe,
    PaceReadingsView,
    PageHeader,
    RouteMap,
    RouterLink,
  ],
  templateUrl: './run.html',
  styleUrl: './run.css',
})
export class RunPage implements OnDestroy {
  protected readonly tracker = inject(RunTracker);
  private readonly router = inject(Router);
  private readonly workouts = inject(WorkoutService);

  /** Query parameter with the chosen workout. Absent in a free run. */
  readonly workout = input<string>();
  protected readonly chosen = computed(() => this.workouts.find(this.workout()));
  protected readonly formatPace = formatPace;
  protected readonly needsPaceReview = needsPaceReview;
  protected readonly paceSummary = paceSummary;
  protected readonly planDetails = planDetails;
  protected readonly workoutName = workoutName;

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

  protected readonly heading = computed(() => {
    const workout = this.tracker.session()?.workout?.workout;
    return workout ? workoutName(workout) : 'Corrida com GPS';
  });

  /** The open run follows its own workout, not the one just chosen. */
  protected readonly isAnotherWorkout = computed(() => {
    const chosen = this.chosen();
    const session = this.tracker.session();
    return !!chosen && !!session && session.workout?.workout.id !== chosen.id;
  });

  protected readonly needsReview = computed(() => {
    const chosen = this.chosen();
    return !!chosen && needsPaceReview(chosen);
  });

  /** Target of the open part or, during a rest, of the next interval. */
  protected readonly target = computed(() => {
    const progress = this.tracker.session()?.workout;
    const pace = progress?.workout.pace;
    if (!pace || progress.phase === 'done') return null;
    return targetOf(pace, currentLap(progress));
  });

  /** Current step of the workout, with what is left of it. */
  protected readonly step = computed(() => {
    const progress = this.tracker.session()?.workout;
    if (!progress) return null;
    const { phase, phaseStart, laps, workout } = progress;
    const { plan } = workout;
    const secondsLeft = (total: number) =>
      Math.max(0, Math.ceil(phaseStart.ms / 1000 + total - this.tracker.elapsedSeconds()));
    if (phase === 'done') {
      return { title: 'Meta do treino atingida!', seconds: null, left: null, note: null };
    }
    if (phase === 'rest' && plan.kind === 'intervals') {
      const note = `Depois: tiro ${laps.length + 1} de ${plan.repetitions}`;
      return { title: 'Descanso', seconds: secondsLeft(plan.restSeconds), left: null, note };
    }
    if (plan.kind === 'time') {
      const note = 'O app mede a distância até o fim do tempo.';
      return {
        title: 'Tempo que falta',
        seconds: secondsLeft(plan.minutes * 60),
        left: null,
        note,
      };
    }
    const done = this.tracker.distanceKm() * 1000 - phaseStart.distanceM;
    const left = formatMeters(Math.ceil(Math.max(0, plan.distanceM - done) / 10) * 10);
    const title =
      plan.kind === 'intervals'
        ? `Tiro ${laps.length + 1} de ${plan.repetitions}`
        : 'Distância que falta';
    return { title, seconds: null, left, note: plan.kind === 'intervals' ? 'para terminar' : null };
  });

  /** Shown before saving when the goal of the workout was not reached. */
  protected readonly unfinished = computed(() => {
    const progress = this.tracker.session()?.workout;
    if (!progress || progress.phase === 'done') return null;
    return resultText(toResult(progress, true), {
      distanceKm: this.tracker.distanceKm(),
      durationSeconds: this.tracker.elapsedSeconds(),
    });
  });

  protected resume(): void {
    this.confirming.set(null);
    this.tracker.resume();
  }

  /**
   * Product rule: whoever taps "Finalizar" has stopped, so the run pauses at once, before the
   * confirmation. "Continuar" resumes it right away, from the same point.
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
