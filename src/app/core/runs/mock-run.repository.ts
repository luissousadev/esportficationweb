import { Injectable, inject } from '@angular/core';
import { DEMO_USER_ID, MOCK_DELAY_MS } from '../auth/auth.mock-data';
import { readStored, writeStored } from '../platform/storage';
import { DEMO_SCENARIO } from './demo-scenario';
import { DEMO_RUNS, THIRD_COMPLETED_RUN } from './run.fixtures';
import { Run } from './run.models';

/**
 * Only the demo account has fictional runs. New accounts start empty.
 * GPS runs are saved in this browser and replace the fictional ones, so they are never added up.
 */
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
    const recorded = readRuns(userId);
    if (recorded.length) return recorded;
    if (userId !== DEMO_USER_ID || this.scenario === 'empty') return [];
    return this.scenario === 'goal-reached' ? [...DEMO_RUNS, THIRD_COMPLETED_RUN] : [...DEMO_RUNS];
  }

  async save(userId: string, run: Run): Promise<void> {
    this.write(userId, [...readRuns(userId).filter(({ id }) => id !== run.id), run]);
  }

  async remove(userId: string, runId: string): Promise<void> {
    this.write(
      userId,
      readRuns(userId).filter(({ id }) => id !== runId),
    );
  }

  private write(userId: string, runs: Run[]): void {
    if (!writeStored(storageKey(userId), runs)) throw new Error('Storage unavailable');
  }
}

function readRuns(userId: string): Run[] {
  const stored = readStored(storageKey(userId));
  return Array.isArray(stored) ? stored.filter(isStoredRun) : [];
}

function isStoredRun(value: unknown): value is Run {
  const run = value as Run | null;
  return typeof run?.id === 'string' && typeof run.startedAt === 'string' && run.source === 'gps';
}

function storageKey(userId: string): string {
  return `sportfication.gps-runs.v1.${userId}`;
}
