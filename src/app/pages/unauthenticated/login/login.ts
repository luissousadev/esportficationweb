import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ProfileService } from '../../../core/profile/profile.service';
import { ThemeToggle } from '../../../shared/theme-toggle/theme-toggle';

/** Checks the accounts of this browser. The first access goes through the onboarding questions. */
@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggle],
  templateUrl: './login.html',
  styleUrl: '../auth.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);

  protected readonly passwordVisible = signal(false);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected isInvalid(field: 'email' | 'password'): boolean {
    const control = this.loginForm.controls[field];
    return control.touched && control.invalid;
  }

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected async submitLogin(): Promise<void> {
    if (this.submitting()) return;
    this.errorMessage.set('');
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    const { email, password } = this.loginForm.getRawValue();
    this.submitting.set(true);
    const result = await this.auth.login(email, password);
    this.submitting.set(false);
    if (result.ok) await this.router.navigateByUrl(this.profiles.startUrl());
    else this.errorMessage.set(result.message);
  }

  protected async enterDemo(): Promise<void> {
    this.auth.enterDemo();
    await this.router.navigateByUrl(this.profiles.startUrl());
  }
}
