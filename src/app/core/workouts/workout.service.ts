import { Injectable, inject, linkedSignal, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { readStored, writeStored } from '../platform/storage';
import { Workout, isWorkout } from './workout';

/** Saves the workouts in this browser only, under the account id. */
@Injectable({ providedIn: 'root' })
export class WorkoutService {
  private readonly auth = inject(AuthService);
  private readonly current = linkedSignal<Workout[]>(() => {
    const id = this.auth.user()?.id;
    const stored = id ? readStored(storageKey(id)) : null;
    return Array.isArray(stored) ? stored.filter(isWorkout) : [];
  });

  readonly workouts = this.current.asReadonly();
  /** True when the last change could not be saved and will be lost on reload. */
  readonly saveFailed = signal(false);

  find(id: string | undefined): Workout | null {
    return this.current().find((workout) => workout.id === id) ?? null;
  }

  /** Runs keep their own copy, so changing a workout never changes the history. */
  save(workout: Workout): void {
    const exists = this.current().some(({ id }) => id === workout.id);
    this.update(
      exists
        ? this.current().map((item) => (item.id === workout.id ? workout : item))
        : [workout, ...this.current()],
    );
  }

  remove(id: string): void {
    this.update(this.current().filter((workout) => workout.id !== id));
  }

  private update(workouts: Workout[]): void {
    const id = this.auth.user()?.id;
    if (!id) return;
    this.current.set(workouts);
    this.saveFailed.set(!writeStored(storageKey(id), workouts));
  }
}

function storageKey(userId: string): string {
  return `sportfication.workouts.v1.${userId}`;
}
