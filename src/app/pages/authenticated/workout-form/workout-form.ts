import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { localDate } from '../../../core/platform/dates';
import { decimalText, parseDecimal } from '../../../core/platform/numbers';
import {
  WORKOUT_KINDS,
  WORKOUT_LIMITS,
  Workout,
  WorkoutKind,
  WorkoutPlan,
  isPlan,
  planDetails,
} from '../../../core/workouts/workout';
import { WorkoutService } from '../../../core/workouts/workout.service';
import { PageHeader } from '../../../shared/page-header/page-header';

/** Creates, edits, duplicates, and deletes a workout, on one screen with a live summary. */
@Component({
  selector: 'app-workout-form-page',
  imports: [PageHeader, ReactiveFormsModule, RouterLink],
  templateUrl: './workout-form.html',
  styleUrl: './workout-form.css',
})
export class WorkoutFormPage implements OnInit {
  private readonly service = inject(WorkoutService);
  private readonly router = inject(Router);

  /** Route parameter. Absent when creating. */
  readonly id = input<string>();
  /** Query parameter with the workout to duplicate. */
  readonly from = input<string>();

  protected readonly editing = computed(() => this.service.find(this.id()));
  protected readonly kinds = WORKOUT_KINDS;
  protected readonly limits = WORKOUT_LIMITS;
  protected readonly planDetails = planDetails;
  protected readonly submitted = signal(false);
  protected readonly confirmingRemoval = signal(false);

  protected readonly form = new FormGroup({
    kind: new FormControl<WorkoutKind>('intervals', { nonNullable: true }),
    repetitions: new FormControl('', { nonNullable: true }),
    repetitionKm: new FormControl('', { nonNullable: true }),
    restMinutes: new FormControl('', { nonNullable: true }),
    restSeconds: new FormControl('', { nonNullable: true }),
    minutes: new FormControl('', { nonNullable: true }),
    distanceKm: new FormControl('', { nonNullable: true }),
    name: new FormControl('', { nonNullable: true }),
    date: new FormControl('', { nonNullable: true }),
  });
  private readonly changes = toSignal(this.form.valueChanges);

  /** Null while a visible field is missing or out of the limits. */
  protected readonly plan = computed<WorkoutPlan | null>(() => {
    this.changes();
    const plan = this.readPlan();
    return isPlan(plan) ? plan : null;
  });

  ngOnInit(): void {
    const workout = this.service.find(this.id() ?? this.from());
    this.form.patchValue({
      name: workout?.name ?? '',
      date: this.id() ? (workout?.date ?? '') : localDate(new Date()),
    });
    if (workout) this.fill(workout.plan);
  }

  private fill(plan: WorkoutPlan): void {
    this.form.patchValue({ kind: plan.kind });
    switch (plan.kind) {
      case 'intervals':
        this.form.patchValue({
          repetitions: String(plan.repetitions),
          repetitionKm: decimalText(plan.distanceM / 1000),
          restMinutes: String(Math.floor(plan.restSeconds / 60)),
          restSeconds: String(plan.restSeconds % 60),
        });
        break;
      case 'time':
        this.form.patchValue({ minutes: String(plan.minutes) });
        break;
      case 'distance':
        this.form.patchValue({ distanceKm: decimalText(plan.distanceM / 1000) });
    }
  }

  /** Checks one field by putting it in a plan whose other values are valid. */
  protected isInvalid(field: 'repetitions' | 'repetitionKm' | 'minutes' | 'distanceKm'): boolean {
    const control = this.form.controls[field];
    if (!this.submitted() && !control.touched) return false;
    const value = parseDecimal(control.value) ?? NaN;
    const intervals = { kind: 'intervals', repetitions: 1, distanceM: 1000, restSeconds: 0 };
    return !isPlan(
      {
        repetitions: { ...intervals, repetitions: value },
        repetitionKm: { ...intervals, distanceM: toMeters(value) },
        minutes: { kind: 'time', minutes: value },
        distanceKm: { kind: 'distance', distanceM: toMeters(value) },
      }[field],
    );
  }

  protected isRestInvalid(): boolean {
    const { restMinutes, restSeconds } = this.form.controls;
    if (!this.submitted() && !restSeconds.touched) return false;
    if (!this.submitted() && !restMinutes.touched && !restSeconds.value) return false;
    const intervals = { kind: 'intervals', repetitions: 1, distanceM: 1000 };
    return !isPlan({ ...intervals, restSeconds: this.readRest() });
  }

  /** The pace has its own screen, right after this one. */
  protected async save(): Promise<void> {
    this.submitted.set(true);
    const plan = this.plan();
    if (!plan) return;
    const { name, date } = this.form.getRawValue();
    const workout: Workout = {
      id: this.editing()?.id ?? crypto.randomUUID(),
      name: name.trim(),
      date: date || null,
      plan,
      pace: this.service.find(this.id() ?? this.from())?.pace,
    };
    this.service.save(workout);
    await this.router.navigate(['/workouts', workout.id, 'pace']);
  }

  protected async remove(id: string): Promise<void> {
    this.service.remove(id);
    await this.router.navigateByUrl('/workouts');
  }

  /** The rest is required, and 0 means none. One of the two fields may stay empty. */
  private readRest(): number {
    const { restMinutes, restSeconds } = this.form.getRawValue();
    if (!restMinutes.trim() && !restSeconds.trim()) return NaN;
    const minutes = parseDecimal(restMinutes.trim() || '0') ?? NaN;
    const seconds = parseDecimal(restSeconds.trim() || '0') ?? NaN;
    return Number.isInteger(minutes) && seconds < 60 ? minutes * 60 + seconds : NaN;
  }

  private readPlan(): unknown {
    const value = this.form.getRawValue();
    const number = (text: string) => parseDecimal(text) ?? NaN;
    switch (value.kind) {
      case 'intervals':
        return {
          kind: 'intervals',
          repetitions: number(value.repetitions),
          distanceM: toMeters(number(value.repetitionKm)),
          restSeconds: this.readRest(),
        };
      case 'time':
        return { kind: 'time', minutes: number(value.minutes) };
      case 'distance':
        return { kind: 'distance', distanceM: toMeters(number(value.distanceKm)) };
    }
  }
}

function toMeters(km: number): number {
  return Math.round(km * 1000);
}
