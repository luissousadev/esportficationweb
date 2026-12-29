import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MilestoneService } from '../../core/milestones/milestone.service';
import { RunTracker } from '../../core/tracking/run-tracker';
import { ClockPipe } from '../../shared/format.pipes';

/** Scrollable page area with the main tabs fixed at the bottom. */
@Component({
  selector: 'app-authenticated-layout',
  imports: [ClockPipe, RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './authenticated-layout.html',
  styleUrl: './authenticated-layout.css',
})
export class AuthenticatedLayout {
  private readonly router = inject(Router);
  protected readonly tracker = inject(RunTracker);
  /** The run screen already shows the run. */
  protected readonly showActiveRun = computed(
    () =>
      this.tracker.session()?.status === 'running' &&
      !/^\/run(\?|$)/.test(this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? ''),
  );
  protected readonly tabs = [
    { path: '/home', label: 'Início', icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4Z' },
    { path: '/history', label: 'Histórico', icon: 'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1' },
    { path: '/evolution', label: 'Evolução', icon: 'M5 20v-6M12 20V9M19 20V4' },
    {
      path: '/profile',
      label: 'Perfil',
      icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.5-6 8-6s8 2 8 6',
    },
  ];

  constructor() {
    // Starts the milestone rule for every signed-in screen.
    inject(MilestoneService);
  }
}
