import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/platform/theme.service';

/** Switches between the light and dark modes. The icon shows the mode it switches to. */
@Component({
  selector: 'app-theme-toggle',
  template: `
    <button
      type="button"
      [attr.aria-label]="theme() === 'dark' ? 'Usar modo claro' : 'Usar modo escuro'"
      (click)="service.toggle()"
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path
          [attr.d]="theme() === 'dark' ? sun : moon"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  `,
  styles: `
    :host {
      display: block;
      margin-left: auto;
    }
    button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 1px solid var(--color-border);
      border-radius: 50%;
      background: var(--color-surface);
      color: var(--color-link);
      cursor: pointer;
    }
  `,
})
export class ThemeToggle {
  protected readonly service = inject(ThemeService);
  protected readonly theme = this.service.theme;
  protected readonly moon = 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z';
  protected readonly sun =
    'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';
}
