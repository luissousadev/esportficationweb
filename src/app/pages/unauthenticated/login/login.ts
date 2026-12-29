import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProfileService } from '../../../core/profile/profile.service';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

/** The fields are only visual: the button always opens the demo account.
 * The first access goes through the onboarding questions. */

@Component({
  selector: 'app-login-page',
  imports: [RouterLink, ThemeToggle],
  templateUrl: './login.html',
  styleUrl: '../auth.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly profile = inject(ProfileService).profile;
  private readonly router = inject(Router);

  protected readonly passwordVisible = signal(false);

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected async enter(event: Event): Promise<void> {
    event.preventDefault();
    this.auth.enterDemo();
    await this.router.navigateByUrl(this.profile() ? '/home' : '/onboarding/1');
  }
}
