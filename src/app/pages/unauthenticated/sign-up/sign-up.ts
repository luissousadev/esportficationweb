import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { newPasswordControls, passwordsMatch } from '../../../core/auth/new-password';
import { NewPassword } from '../../../shared/new-password/new-password';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

@Component({
  selector: 'app-sign-up-page',
  imports: [NewPassword, ReactiveFormsModule, RouterLink, ThemeToggle],
  templateUrl: './sign-up.html',
  styleUrl: '../auth.css',
})
export class SignUpPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly signUpForm = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      ...newPasswordControls(),
    },
    { validators: passwordsMatch },
  );

  protected isInvalid(field: 'name' | 'email'): boolean {
    const control = this.signUpForm.controls[field];
    return control.touched && control.invalid;
  }

  protected async submitSignUp(): Promise<void> {
    if (this.submitting()) return;
    this.errorMessage.set('');
    if (this.signUpForm.invalid) {
      this.signUpForm.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.signUpForm.getRawValue();
    this.submitting.set(true);
    const result = await this.auth.signUp({ name, email, password });
    this.submitting.set(false);
    if (result.ok) {
      await this.router.navigateByUrl('/onboarding/1');
    } else {
      this.errorMessage.set(result.message);
    }
  }
}
