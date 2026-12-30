import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { DEMO_USER_ID } from '../auth/auth.mock-data';
import { AuthService } from '../auth/auth.service';
import { Run, RunStatus } from './run.models';
import { RunRepository } from './run.repository';

export type StatusFilter = 'all' | RunStatus;
export type WeekFilter = 'this-week' | 'last-week' | 'all';

/** Runs of the signed-in user. Also keeps the history filters while the user navigates. */
@Injectable({ providedIn: 'root' })
export class RunStore {
  private readonly repository = inject(RunRepository);
  private readonly auth = inject(AuthService);
  private readonly userId = computed(() => this.auth.user()?.id);
  private request = 0;

  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  readonly runs = signal<readonly Run[]>([]);
  /** True when the runs were recorded by GPS. They are never mixed with the fictional ones. */
  readonly isRecorded = computed(() => this.runs().some((run) => run.source === 'gps'));
  /** True with the fictional runs and their fixed date. Other accounts always use the real date. */
  readonly isDemo = computed(() => this.userId() === DEMO_USER_ID && !this.isRecorded());
  readonly statusFilter = signal<StatusFilter>('all');
  readonly weekFilter = signal<WeekFilter>('this-week');

  constructor() {
    effect(() => {
      this.userId();
      untracked(() => {
        this.statusFilter.set('all');
        this.weekFilter.set('this-week');
        void this.load();
      });
    });
  }

  /** Returns false when the run could not be saved. */
  async save(userId: string, run: Run): Promise<boolean> {
    return this.change(() => this.repository.save(userId, run));
  }

  async remove(runId: string): Promise<boolean> {
    const userId = this.userId();
    return !!userId && this.change(() => this.repository.remove(userId, runId));
  }

  private async change(action: () => Promise<void>): Promise<boolean> {
    try {
      await action();
    } catch {
      return false;
    }
    void this.load();
    return true;
  }

  async load(): Promise<void> {
    const request = ++this.request;
    const userId = this.userId();
    this.runs.set([]);
    this.state.set('loading');
    if (!userId) return;
    try {
      const runs = await this.repository.list(userId);
      if (request !== this.request) return;
      this.runs.set(uniqueNewestFirst(runs));
      this.state.set('ready');
    } catch {
      if (request === this.request) this.state.set('error');
    }
  }
}

function uniqueNewestFirst(runs: readonly Run[]): Run[] {
  return [...new Map(runs.map((run) => [run.id, run])).values()].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  );
}
