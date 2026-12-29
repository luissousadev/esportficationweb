import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

/** Title of an inner screen, always with a Back link to its parent. */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, ThemeToggle],
  template: `
    <div class="top-bar">
      <a class="back-link" [routerLink]="backTo()">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path
            d="m15 5-7 7 7 7"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        Voltar
      </a>
      <app-theme-toggle />
    </div>
    <h1>{{ heading() }}</h1>
  `,
  styles: `
    :host {
      display: block;
    }
    h1 {
      margin: 14px 0 0;
    }
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly backTo = input.required<string>();
}
