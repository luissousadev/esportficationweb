import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { paceSummary } from '../../../core/workouts/pace';
import { needsPaceReview, planDetails, workoutName } from '../../../core/workouts/workout';
import { WorkoutService } from '../../../core/workouts/workout.service';
import { PageHeader } from '../../../shared/page-header/page-header';

@Component({
  selector: 'app-workouts-page',
  imports: [DatePipe, PageHeader, RouterLink],
  templateUrl: './workouts.html',
  styleUrl: './workouts.css',
})
export class WorkoutsPage {
  protected readonly service = inject(WorkoutService);
  protected readonly needsPaceReview = needsPaceReview;
  protected readonly paceSummary = paceSummary;
  protected readonly planDetails = planDetails;
  protected readonly workoutName = workoutName;
}
