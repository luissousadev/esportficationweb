import { Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

/** Password and confirmation fields, used to create an account and to set a new password. */
@Component({
  selector: 'app-new-password',
  imports: [ReactiveFormsModule],
  styleUrl: '../../pages/unauthenticated/auth.css',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-height: 0;
    }
  `,
  template: `
    <div class="field">
      <label for="password">{{ label() }}</label>
      <div class="password-field">
        <input
          id="password"
          [type]="visible() ? 'text' : 'password'"
          [formControl]="password()"
          autocomplete="new-password"
          placeholder="Pelo menos 8 caracteres"
          [attr.aria-invalid]="isInvalid()"
          aria-describedby="password-error"
        />
        <button
          class="password-toggle"
          type="button"
          (click)="visible.set(!visible())"
          [attr.aria-label]="visible() ? 'Ocultar senhas' : 'Mostrar senhas'"
        >
          {{ visible() ? 'Ocultar' : 'Mostrar' }}
        </button>
      </div>
      <p id="password-error" class="error">
        @if (isInvalid()) {
          Use pelo menos 8 caracteres.
        }
      </p>
    </div>
    <div class="field">
      <label for="confirm-password">Confirmar senha</label>
      <input
        id="confirm-password"
        [type]="visible() ? 'text' : 'password'"
        [formControl]="confirmation()"
        autocomplete="new-password"
        placeholder="Repita sua senha"
        [attr.aria-invalid]="isConfirmationInvalid()"
        aria-describedby="confirm-password-error"
      />
      <p id="confirm-password-error" class="error">
        @if (isConfirmationInvalid()) {
          As senhas precisam ser iguais.
        }
      </p>
    </div>
  `,
})
export class NewPassword {
  readonly password = input.required<FormControl<string>>();
  readonly confirmation = input.required<FormControl<string>>();
  readonly label = input('Senha');
  protected readonly visible = signal(false);

  protected isInvalid(): boolean {
    return this.password().touched && this.password().invalid;
  }

  protected isConfirmationInvalid(): boolean {
    const confirmation = this.confirmation();
    return (
      confirmation.touched && (!confirmation.value || confirmation.value !== this.password().value)
    );
  }
}
