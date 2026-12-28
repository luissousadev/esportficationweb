import { Injectable, inject } from '@angular/core';
import { DEMO_USER_ID, MOCK_DELAY_MS } from '../auth/auth.mock-data';
import { DEMO_SCENARIO } from './demo-scenario';
import { DEMO_RUNS, THIRD_COMPLETED_RUN } from './run.fixtures';
import { Run } from './run.models';

/** Only the demo account has runs. New accounts start empty. */
@Injectable({ providedIn: 'root' })
export class MockRunRepository {
  private readonly scenario = inject(DEMO_SCENARIO);
  private failuresLeft = this.scenario === 'error' ? 1 : 0;

  async list(userId: string): Promise<Run[]> {
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    if (this.failuresLeft > 0) {
      this.failuresLeft--;
      throw new Error('Simulated failure');
    }
    if (userId !== DEMO_USER_ID || this.scenario === 'empty') return [];
    return this.scenario === 'goal-reached' ? [...DEMO_RUNS, THIRD_COMPLETED_RUN] : [...DEMO_RUNS];
  }
}
