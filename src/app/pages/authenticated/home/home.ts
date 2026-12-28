import { DatePipe } from '@angular/common';
import { Component, OnDestroy, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { MilestoneService } from '../../../core/milestones/milestone.service';
import { ProfileService } from '../../../core/profile/profile.service';
import { ProgressService } from '../../../core/progress/progress.service';
import { RunData } from '../../../shared/run-data/run-data';

@Component({
  selector: 'app-home-page',
  imports: [DatePipe, RouterLink, RunData],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePage implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly profile = inject(ProfileService).profile;
  protected readonly milestone = inject(MilestoneService);
  protected readonly progress = inject(ProgressService);
  protected readonly dateFormat = "EEEE, d 'de' MMMM";
  protected readonly name = computed(() => this.profile()?.displayName || this.auth.user()?.name);

  /** The celebration is shown once: leaving the screen also ends it. */
  ngOnDestroy(): void {
    this.milestone.finishCelebration();
  }
}
