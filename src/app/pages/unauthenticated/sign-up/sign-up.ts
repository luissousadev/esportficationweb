import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

function passwordsMatch(form: AbstractControl): ValidationErrors | null {
  return form.get('password')?.value === form.get('confirmPassword')?.value
    ? null
    : { passwordMismatch: true };
}

@Component({
  selector: 'app-sign-up-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggle],
  templateUrl: './sign-up.html',
  styleUrl: '../auth.css',
})
export class SignUpPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly passwordVisible = signal(false);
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
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordsMatch },
  );

  protected isInvalid(field: 'name' | 'email' | 'password'): boolean {
    const control = this.signUpForm.controls[field];
    return control.touched && control.invalid;
  }

  protected isConfirmationInvalid(): boolean {
    const control = this.signUpForm.controls.confirmPassword;
    return control.touched && (control.invalid || this.signUpForm.hasError('passwordMismatch'));
  }

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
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
