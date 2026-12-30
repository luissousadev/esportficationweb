import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { newPasswordControls, passwordsMatch } from '../../../core/auth/new-password';
import { NewPassword } from '../../../shared/new-password/new-password';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

/** Sets a new password on the device itself, because the accounts are local and work offline. */
@Component({
  selector: 'app-forgot-password-page',
  imports: [NewPassword, ReactiveFormsModule, RouterLink, ThemeToggle],
  templateUrl: './forgot-password.html',
  styleUrl: '../auth.css',
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);

  protected readonly step = signal<'email' | 'password' | 'done'>('email');
  protected readonly email = signal('');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly emailForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
  protected readonly passwordForm = new FormGroup(newPasswordControls(), {
    validators: passwordsMatch,
  });

  protected isEmailInvalid(): boolean {
    const { email } = this.emailForm.controls;
    return email.touched && email.invalid;
  }

  protected submitEmail(): void {
    this.errorMessage.set('');
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    const email = this.emailForm.getRawValue().email.trim();
    if (!this.auth.hasAccount(email)) {
      this.errorMessage.set('Não há conta com este e-mail neste aparelho e navegador.');
      return;
    }
    this.email.set(email);
    this.step.set('password');
  }

  protected async submitPassword(): Promise<void> {
    if (this.submitting()) return;
    this.errorMessage.set('');
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    const result = await this.auth.resetPassword(
      this.email(),
      this.passwordForm.getRawValue().password,
    );
    this.submitting.set(false);
    if (result.ok) this.step.set('done');
    else this.errorMessage.set(result.message);
  }
}
