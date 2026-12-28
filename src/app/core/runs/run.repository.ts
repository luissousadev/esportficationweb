import { Injectable } from '@angular/core';
import { MockRunRepository } from './mock-run.repository';
import { Run } from './run.models';

/** Data contract for runs. Point `useExisting` to an API adapter when the backend exists. */
@Injectable({ providedIn: 'root', useExisting: MockRunRepository })
export abstract class RunRepository {
  abstract list(userId: string): Promise<Run[]>;
  /** Saving the same id again replaces the run. Rejects when it could not be saved. */
  abstract save(userId: string, run: Run): Promise<void>;
  abstract remove(userId: string, runId: string): Promise<void>;
}
