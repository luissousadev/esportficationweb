import { Component, OnDestroy, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  GOAL_LIMITS,
  Goal,
  GoalUnit,
  Goals,
  PERIODS,
  Period,
  goalAmount,
  isValidTarget,
} from '../../../core/goals/goals';
import { decimalText, parseDecimal } from '../../../core/platform/numbers';
import { GoalDraft, ProfileService, RunnerProfile } from '../../../core/profile/profile.service';
import { PageHeader } from '../../../shared/page-header/page-header';

/** Edits the display name and the day, week, and month goals. All goals are optional. */
@Component({
  selector: 'app-goal-page',
  imports: [PageHeader, ReactiveFormsModule],
  templateUrl: './goal.html',
  styleUrl: './goal.css',
})
export class GoalPage implements OnDestroy {
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly initial = this.profiles.draft() ?? toDraft(this.profiles.profile());
  private saved = false;

  protected readonly periods = [
    { value: 'day', label: 'Meta do dia', of: 'por dia' },
    { value: 'week', label: 'Meta da semana', of: 'por semana' },
    { value: 'month', label: 'Meta do mês', of: 'por mês' },
  ] as const;
  protected readonly units = [
    { value: 'runs', label: 'Corridas', amount: 'Quantas corridas' },
    { value: 'km', label: 'Distância', amount: 'Quantos km' },
    { value: 'minutes', label: 'Tempo', amount: 'Quantos minutos' },
  ] as const;

  protected readonly form = new FormGroup({
    displayName: new FormControl(this.initial.displayName, {
      nonNullable: true,
      validators: [Validators.maxLength(40)],
    }),
    day: goalGroup('day', this.initial),
    week: goalGroup('week', this.initial),
    month: goalGroup('month', this.initial),
  });

  protected amountLabel(period: Period): string | undefined {
    return this.units.find(({ value }) => value === this.form.controls[period].value.unit)?.amount;
  }

  protected isInvalid(period: Period): boolean {
    const group = this.form.controls[period];
    return group.controls.target.touched && group.invalid;
  }

  protected limits(period: Period): string {
    const unit = this.form.controls[period].getRawValue().unit || 'runs';
    const { min, max } = GOAL_LIMITS[period][unit];
    return `Digite um valor de ${goalAmount(min, unit)} a ${goalAmount(max, unit)}.`;
  }

  protected async save(): Promise<void> {
    const profile = this.profiles.profile();
    if (this.form.invalid || !profile) {
      this.form.markAllAsTouched();
      return;
    }
    const draft = this.form.getRawValue();
    const goals = Object.fromEntries(
      PERIODS.map((period) => [period, toGoal(draft[period])]),
    ) as Goals;
    this.profiles.save({ ...profile, displayName: draft.displayName.trim(), goals });
    this.saved = true;
    await this.router.navigateByUrl('/goals');
  }

  /** Keeps what was typed if the user leaves without saving. */
  ngOnDestroy(): void {
    this.profiles.draft.set(this.saved || !this.form.dirty ? null : this.form.getRawValue());
  }
}

function goalGroup(period: Period, draft: GoalDraft) {
  return new FormGroup(
    {
      unit: new FormControl<GoalUnit | ''>(draft[period].unit, { nonNullable: true }),
      target: new FormControl(draft[period].target, { nonNullable: true }),
    },
    {
      validators: (group) => {
        const { unit, target } = group.value as GoalDraft[Period];
        const isValid = !unit || isValidTarget(period, unit, parseDecimal(target));
        return isValid ? null : { target: true };
      },
    },
  );
}

function toGoal({ unit, target }: GoalDraft[Period]): Goal | null {
  const amount = parseDecimal(target);
  return unit && amount !== null ? { unit, target: amount } : null;
}

function toDraft(profile: RunnerProfile | null): GoalDraft {
  const text = (period: Period): GoalDraft[Period] => {
    const goal = profile?.goals[period];
    return { unit: goal?.unit ?? '', target: decimalText(goal?.target) };
  };
  return {
    displayName: profile?.displayName ?? '',
    day: text('day'),
    week: text('week'),
    month: text('month'),
  };
}
