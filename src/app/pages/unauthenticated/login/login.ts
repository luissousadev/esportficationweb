import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

/** The fields are only visual: the button always opens the demo account. */
@Component({
  selector: 'app-login-page',
  imports: [RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly passwordVisible = signal(false);

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected async enter(event: Event): Promise<void> {
    event.preventDefault();
    this.auth.enterDemo();
    await this.router.navigateByUrl('/home');
  }
}
