import { Component, OnDestroy, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  MAX_WEEKLY_TARGET,
  MIN_WEEKLY_TARGET,
  ProfileService,
} from '../../../core/profile/profile.service';
import { PageHeader } from '../../../shared/page-header/page-header';

/** Edits the display name and the weekly goal. The other answers belong to the onboarding. */
@Component({
  selector: 'app-goal-page',
  imports: [PageHeader, ReactiveFormsModule],
  templateUrl: './goal.html',
  styleUrl: './goal.css',
})
export class GoalPage implements OnDestroy {
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);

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
    weeklyTarget: new FormControl<number | null>(this.initial?.weeklyTarget ?? null, [
      Validators.required,
    ]),
  });
  private saved = false;

  protected isTargetInvalid(): boolean {
    const control = this.form.controls.weeklyTarget;
    return control.touched && control.invalid;
  }

  protected async save(): Promise<void> {
    const { displayName, weeklyTarget } = this.form.getRawValue();
    const profile = this.profiles.profile();
    if (this.form.invalid || !weeklyTarget || !profile) {
      this.form.markAllAsTouched();
      return;
    }
    this.profiles.save({ ...profile, displayName: displayName.trim(), weeklyTarget });
    this.saved = true;
    await this.router.navigateByUrl('/home');
  }

  /** Keeps what was typed if the user leaves without saving. */
  ngOnDestroy(): void {
    this.profiles.draft.set(this.saved || !this.form.dirty ? null : this.form.getRawValue());
  }
}
