import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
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
