import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

@Component({
  selector: 'app-forgot-password-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggle],
  templateUrl: './forgot-password.html',
  styleUrl: '../auth.css',
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);

  protected readonly submitting = signal(false);
  protected readonly submittedEmail = signal('');
  protected readonly resetForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  protected async submitRequest(): Promise<void> {
    if (this.submitting()) return;
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }
    const { email } = this.resetForm.getRawValue();
    this.submitting.set(true);
    await this.auth.requestPasswordReset(email);
    this.submitting.set(false);
    this.submittedEmail.set(email);
  }
}
