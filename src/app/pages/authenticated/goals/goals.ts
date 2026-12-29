import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProfileService } from '../../../core/profile/profile.service';
import { periodRange } from '../../../core/progress/progress';
import { ProgressService } from '../../../core/progress/progress.service';
import { paceSummary } from '../../../core/workouts/pace';
import { needsPaceReview, planDetails, workoutName } from '../../../core/workouts/workout';
import { resultText } from '../../../core/workouts/workout-progress';
import { GoalRow } from '../../../shared/goal-row/goal-row';
import { PageHeader } from '../../../shared/page-header/page-header';
import { RunData } from '../../../shared/run-data/run-data';

/** Follows the goals in the product order: workout, day, week, and month. */
@Component({
  selector: 'app-goals-page',
  imports: [DatePipe, GoalRow, PageHeader, RouterLink, RunData],
  templateUrl: './goals.html',
  styleUrl: './goals.css',
})
export class GoalsPage {
  protected readonly progress = inject(ProgressService);
  protected readonly profile = inject(ProfileService).profile;
  protected readonly periods = [
    { value: 'day', label: 'Hoje', missing: 'Você ainda não tem meta para o dia.' },
    { value: 'week', label: 'Semana', missing: 'Você ainda não tem meta para a semana.' },
    { value: 'month', label: 'Mês', missing: 'Você ainda não tem meta para o mês.' },
  ] as const;
  protected readonly needsPaceReview = needsPaceReview;
  protected readonly paceSummary = paceSummary;
  protected readonly planDetails = planDetails;
  protected readonly resultText = resultText;
  protected readonly workoutName = workoutName;

  protected monthStart(): Date {
    return periodRange('month', this.progress.today()).start;
  }
}
