import { Component, OnDestroy, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { COUNTRIES, isCountry } from '../../../core/game-profile/countries';
import {
  GENDERS,
  GameProfile,
  LIMITS,
  ageOn,
  isGender,
  isWithin,
  parseDecimal,
} from '../../../core/game-profile/game-profile';
import {
  GameProfileDraft,
  GameProfileService,
} from '../../../core/game-profile/game-profile.service';
import { CLOCK } from '../../../core/platform/clock';
import { PageHeader } from '../../../shared/page-header/page-header';

/** Collects the data required to start the gamification. */
@Component({
  selector: 'app-game-profile-page',
  imports: [PageHeader, ReactiveFormsModule],
  templateUrl: './game-profile.html',
  styleUrl: './game-profile.css',
})
export class GameProfilePage implements OnDestroy {
  protected readonly service = inject(GameProfileService);
  private readonly router = inject(Router);
  private readonly today = inject(CLOCK)();
  private readonly initial = this.service.draft() ?? toDraft(this.service.saved());
  private finished = false;

  protected readonly countries = COUNTRIES;
  protected readonly genders = GENDERS;
  protected readonly conditionsLength = LIMITS.conditionsLength;
  protected readonly confirmingRemoval = signal(false);
  protected readonly form = new FormGroup(
    {
      birthDate: new FormControl(this.initial.birthDate, {
        nonNullable: true,
        validators: [check((text) => isWithin(ageOn(text, this.today), LIMITS.age))],
      }),
      country: new FormControl(this.initial.country, {
        nonNullable: true,
        validators: [check(isCountry)],
      }),
      gender: new FormControl(this.initial.gender, {
        nonNullable: true,
        validators: [check(isGender)],
      }),
      weight: new FormControl(this.initial.weight, {
        nonNullable: true,
        validators: [check((text) => isWithin(parseDecimal(text), LIMITS.weightKg))],
      }),
      height: new FormControl(this.initial.height, {
        nonNullable: true,
        validators: [check((text) => isWithin(parseDecimal(text), LIMITS.heightCm))],
      }),
      hasConditions: new FormControl<boolean | null>(this.initial.hasConditions, [
        Validators.required,
      ]),
      conditions: new FormControl(this.initial.conditions, {
        nonNullable: true,
        validators: [Validators.maxLength(LIMITS.conditionsLength)],
      }),
    },
    { validators: describedConditions },
  );

  protected isInvalid(field: keyof GameProfileDraft): boolean {
    const control = this.form.controls[field];
    const missing = field === 'conditions' && this.form.hasError('conditionsMissing');
    return control.touched && (control.invalid || missing);
  }

  protected async save(): Promise<void> {
    const { birthDate, country, gender, weight, height, hasConditions, conditions } =
      this.form.getRawValue();
    const weightKg = parseDecimal(weight);
    const heightCm = parseDecimal(height);
    if (this.form.invalid || !isGender(gender) || weightKg === null || heightCm === null) {
      this.form.markAllAsTouched();
      return;
    }
    this.service.save({
      birthDate,
      country,
      gender,
      weightKg,
      heightCm,
      conditions: hasConditions ? conditions.trim() : null,
    });
    await this.leave();
  }

  protected async remove(): Promise<void> {
    this.service.remove();
    await this.leave();
  }

  /** Keeps what was typed if the user leaves without saving. */
  ngOnDestroy(): void {
    this.service.draft.set(this.finished || !this.form.dirty ? null : this.form.getRawValue());
  }

  private async leave(): Promise<void> {
    this.finished = true;
    await this.router.navigateByUrl('/profile');
  }
}

function check(isValid: (text: string) => boolean): ValidatorFn {
  return (control) => (isValid(control.value) ? null : { invalid: true });
}

function describedConditions(form: AbstractControl): ValidationErrors | null {
  const missing = form.get('hasConditions')?.value && !form.get('conditions')?.value.trim();
  return missing ? { conditionsMissing: true } : null;
}

function toDraft(saved: Partial<GameProfile> | null): GameProfileDraft {
  const conditions = saved?.conditions;
  return {
    birthDate: saved?.birthDate ?? '',
    country: saved?.country ?? '',
    gender: saved?.gender ?? '',
    weight: decimalText(saved?.weightKg),
    height: decimalText(saved?.heightCm),
    hasConditions: conditions === undefined ? null : conditions !== null,
    conditions: conditions ?? '',
  };
}

function decimalText(value: number | undefined): string {
  return value === undefined ? '' : String(value).replace('.', ',');
}
