import { DatePipe } from '@angular/common';
import { Component, OnDestroy, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { MilestoneService } from '../../../core/milestones/milestone.service';
import { ProfileService } from '../../../core/profile/profile.service';
import { answerLabel } from '../../../core/profile/runner-questions';
import { ProgressService } from '../../../core/progress/progress.service';
import { RunTracker } from '../../../core/tracking/run-tracker';
import { workoutName } from '../../../core/workouts/workout';
import { resultText } from '../../../core/workouts/workout-progress';
import { DistancePipe, PacePipe } from '../../../shared/format.pipes';
import { GoalRow } from '../../../shared/goal-row/goal-row';
import { RunData } from '../../../shared/run-data/run-data';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

@Component({
  selector: 'app-home-page',
  imports: [DatePipe, DistancePipe, GoalRow, PacePipe, RouterLink, RunData, ThemeToggle],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePage implements OnDestroy {
  private readonly auth = inject(AuthService);
  protected readonly profile = inject(ProfileService).profile;
  protected readonly milestone = inject(MilestoneService);
  protected readonly progress = inject(ProgressService);
  protected readonly tracker = inject(RunTracker);
  protected readonly resultText = resultText;
  protected readonly workoutName = workoutName;
  protected readonly dateFormat = "EEEE, d 'de' MMMM";
  protected readonly name = computed(() => this.profile()?.displayName || this.auth.user()?.name);

  protected readonly objective = computed(() => answerLabel('objective', this.profile() ?? {}));

  /** The celebration is shown once: leaving the screen also ends it. */
  ngOnDestroy(): void {
    this.milestone.finishCelebration();
  }
}
