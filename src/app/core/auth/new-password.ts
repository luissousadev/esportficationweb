import { AbstractControl, FormControl, ValidationErrors, Validators } from '@angular/forms';

export const MIN_PASSWORD_LENGTH = 8;

/** Fields shared by the forms that create a password. */
export function newPasswordControls() {
  return {
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(MIN_PASSWORD_LENGTH)],
    }),
    confirmPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  };
}

export function passwordsMatch(form: AbstractControl): ValidationErrors | null {
  return form.get('password')?.value === form.get('confirmPassword')?.value
    ? null
    : { passwordMismatch: true };
}
