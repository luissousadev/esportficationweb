import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProfileService } from '../../../core/profile/profile.service';
import { answerLabel } from '../../../core/profile/runner-questions';
import { PageHeader } from '../../../shared/page-header/page-header';

@Component({
  selector: 'app-profile-page',
  imports: [PageHeader, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly profiles = inject(ProfileService);

  protected readonly user = this.auth.user;
  protected readonly profile = this.profiles.profile;
  protected readonly comfortDistance = computed(() =>
    answerLabel('comfortDistance', this.profile() ?? {}),
  );
  protected readonly frequency = computed(() =>
    answerLabel('weeklyFrequency', this.profile() ?? {}),
  );
  protected readonly objective = computed(() => answerLabel('objective', this.profile() ?? {}));

  protected setAchievements(showAchievements: boolean): void {
    const profile = this.profile();
    if (profile) this.profiles.save({ ...profile, showAchievements });
  }

  protected async logout(): Promise<void> {
    this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
