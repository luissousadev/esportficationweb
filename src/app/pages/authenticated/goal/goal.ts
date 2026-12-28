import { Component, OnDestroy, inject, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  MAX_WEEKLY_TARGET,
  MIN_WEEKLY_TARGET,
  ProfileService,
  RUNNER_TYPES,
  RunnerType,
} from '../../../core/profile/profile.service';
import { PageHeader } from '../../../shared/page-header/page-header';

/** Runner profile and weekly goal, used by `/onboarding` and `/goal`. */
@Component({
  selector: 'app-goal-page',
  imports: [PageHeader, ReactiveFormsModule, RouterLink],
  templateUrl: './goal.html',
  styleUrl: './goal.css',
})
export class GoalPage implements OnDestroy {
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);

  /** Route data. */
  readonly onboarding = input(false);

  protected readonly runnerTypes = RUNNER_TYPES;
  protected readonly targets = Array.from(
    { length: MAX_WEEKLY_TARGET - MIN_WEEKLY_TARGET + 1 },
    (_, index) => MIN_WEEKLY_TARGET + index,
  );
  private readonly initial = this.profiles.draft() ?? this.profiles.profile();
  protected readonly form = new FormGroup({
    displayName: new FormControl(this.initial?.displayName ?? '', {
      nonNullable: true,
      validators: [Validators.maxLength(40)],
    }),
    runnerType: new FormControl<RunnerType | null>(this.initial?.runnerType ?? null, [
      Validators.required,
    ]),
    weeklyTarget: new FormControl<number | null>(this.initial?.weeklyTarget ?? null, [
      Validators.required,
    ]),
  });
  private saved = false;

  protected isInvalid(field: 'runnerType' | 'weeklyTarget'): boolean {
    const control = this.form.controls[field];
    return control.touched && control.invalid;
  }

  protected async save(): Promise<void> {
    const { displayName, runnerType, weeklyTarget } = this.form.getRawValue();
    if (this.form.invalid || !runnerType || !weeklyTarget) {
      this.form.markAllAsTouched();
      return;
    }
    this.profiles.save({
      displayName: displayName.trim(),
      runnerType,
      weeklyTarget,
      showAchievements: this.profiles.profile()?.showAchievements ?? true,
    });
    this.saved = true;
    await this.router.navigateByUrl('/home');
  }

  /** Keeps what was typed if the user leaves without saving. */
  ngOnDestroy(): void {
    this.profiles.draft.set(this.saved || !this.form.dirty ? null : this.form.getRawValue());
  }
}
