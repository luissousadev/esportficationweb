import { NgTemplateOutlet } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { decimalText, parseDecimal } from '../../../core/platform/numbers';
import {
  PacePart,
  PacePlan,
  STRETCH_LIMITS,
  isTarget,
  paceFits,
  planSize,
} from '../../../core/workouts/pace';
import {
  Workout,
  formatMeters,
  needsPaceReview,
  planDetails,
  workoutName,
} from '../../../core/workouts/workout';
import { WorkoutService } from '../../../core/workouts/workout.service';
import { PageHeader } from '../../../shared/page-header/page-header';

type PaceKind = 'none' | PacePlan['kind'];

/** Sets the pace of a workout, right after it is created. All values are typed by the user. */
@Component({
  selector: 'app-workout-pace-page',
  imports: [NgTemplateOutlet, PageHeader, ReactiveFormsModule],
  templateUrl: './workout-pace.html',
  styleUrl: './workout-pace.css',
})
export class WorkoutPacePage implements OnInit {
  private readonly service = inject(WorkoutService);
  private readonly router = inject(Router);

  /** Route parameter. */
  readonly id = input.required<string>();
  protected readonly workout = computed(() => this.service.find(this.id()));
  protected readonly isIntervals = computed(() => this.workout()?.plan.kind === 'intervals');
  protected readonly isTime = computed(() => this.workout()?.plan.kind === 'time');
  protected readonly needsReview = computed(() => {
    const workout = this.workout();
    return !!workout && needsPaceReview(workout);
  });
  protected readonly kinds = computed(() => [
    {
      value: 'none',
      label: 'Sem ritmo estabelecido',
      note: 'O app só mede o seu ritmo.',
    },
    { value: 'steady', label: 'Ritmo contínuo', note: 'Um ritmo para o treino todo.' },
    {
      value: 'varied',
      label: 'Ritmos durante o treino',
      note: this.isIntervals() ? 'Um ritmo para cada tiro.' : 'O treino dividido em trechos.',
    },
  ]);
  protected readonly limits = STRETCH_LIMITS;
  protected readonly planDetails = planDetails;
  protected readonly workoutName = workoutName;
  protected readonly submitted = signal(false);

  protected readonly form = new FormGroup({
    kind: new FormControl<PaceKind>('none', { nonNullable: true }),
    steady: partGroup(),
    parts: new FormArray<ReturnType<typeof partGroup>>([]),
  });
  private readonly changes = toSignal(this.form.valueChanges);

  /** How much is missing or left over in the stretches. Null when they match the workout. */
  protected readonly balance = computed(() => {
    this.changes();
    const workout = this.workout();
    if (!workout) return null;
    const sum = this.form.controls.parts.controls.reduce(
      (total, part) => total + (this.readSize(part) || 0),
      0,
    );
    const left = planSize(workout.plan) - sum;
    if (!left) return null;
    const amount = this.isTime() ? `${Math.abs(left) / 60} min` : formatMeters(Math.abs(left));
    return left > 0 ? `Ainda sem trecho: ${amount}.` : `Passou do total do treino: ${amount}.`;
  });

  ngOnInit(): void {
    const workout = this.workout();
    if (!workout) return;
    const { pace, plan } = workout;
    this.form.controls.kind.setValue(pace?.kind ?? 'none');
    if (pace?.kind === 'steady') this.form.controls.steady.setValue(this.toText(pace));
    const parts = pace?.kind === 'varied' ? pace.parts : [];
    const count =
      plan.kind === 'intervals' ? plan.repetitions : Math.max(parts.length, STRETCH_LIMITS.min);
    for (let index = 0; index < count; index++) {
      this.addPart(parts[index]);
    }
  }

  protected addPart(part?: PacePart): void {
    const group = partGroup();
    if (part) group.setValue(this.toText(part));
    this.form.controls.parts.push(group);
  }

  /** Repeats what the user typed. The app never suggests a pace. */
  protected copyToNext(index: number): void {
    const parts = this.form.controls.parts.controls;
    const { minutes, seconds } = parts[index].getRawValue();
    for (const part of parts.slice(index + 1)) part.patchValue({ minutes, seconds });
  }

  protected isPaceInvalid(part: ReturnType<typeof partGroup>): boolean {
    const { minutes, seconds } = part.controls;
    return (this.submitted() || (minutes.touched && seconds.touched)) && !isTarget(readPace(part));
  }

  protected isSizeInvalid(part: ReturnType<typeof partGroup>): boolean {
    return (this.submitted() || part.controls.size.touched) && !this.readSize(part);
  }

  protected async save(start: boolean): Promise<void> {
    this.submitted.set(true);
    const workout = this.workout();
    if (!workout) return;
    const pace = this.readPlan(workout);
    if (pace === null) return;
    this.service.save({ ...workout, pace });
    await this.router.navigate(
      [start ? '/run' : '/workouts'],
      start ? { queryParams: { workout: workout.id } } : {},
    );
  }

  /** Null when something is missing, and undefined without a set pace. */
  private readPlan(workout: Workout): PacePlan | undefined | null {
    const { kind, steady, parts } = this.form.controls;
    if (kind.value === 'none') return undefined;
    if (kind.value === 'steady') {
      const target = readPace(steady);
      return isTarget(target) ? { kind: 'steady', target } : null;
    }
    const read = parts.controls.map((part): PacePart => {
      const target = readPace(part);
      return this.isIntervals() ? { target } : { target, size: this.readSize(part) };
    });
    const pace: PacePlan = { kind: 'varied', parts: read };
    return read.every(({ target }) => isTarget(target)) && paceFits(workout.plan, pace)
      ? pace
      : null;
  }

  /** Meters, or seconds from whole minutes. Zero when it is missing or not valid. */
  private readSize(part: ReturnType<typeof partGroup>): number {
    const size = parseDecimal(part.controls.size.value) ?? 0;
    if (size <= 0) return 0;
    if (this.isTime()) return Number.isInteger(size) ? size * 60 : 0;
    return Math.round(size * 1000);
  }

  private toText({ target, size }: PacePart) {
    return {
      size: size ? decimalText(this.isTime() ? size / 60 : size / 1000) : '',
      minutes: String(Math.floor(target / 60)),
      seconds: String(target % 60),
    };
  }
}

function partGroup() {
  return new FormGroup({
    size: new FormControl('', { nonNullable: true }),
    minutes: new FormControl('', { nonNullable: true }),
    seconds: new FormControl('', { nonNullable: true }),
  });
}

/** Seconds per km. The minutes are required, and empty seconds mean 0. */
function readPace(part: ReturnType<typeof partGroup>): number {
  const minutes = parseDecimal(part.controls.minutes.value) ?? NaN;
  const seconds = parseDecimal(part.controls.seconds.value.trim() || '0') ?? NaN;
  return Number.isInteger(minutes) && seconds < 60 ? minutes * 60 + seconds : NaN;
}
